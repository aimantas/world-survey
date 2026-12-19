import Foundation
import Observation
import StoreKit

/// A dismissible update notice. Only the public app ID and storefront country go to Apple.
@MainActor
@Observable
final class StoreUpdate {
    private(set) var availableVersion: String?
    let storeURL: URL
    private let appID: Int
    private let defaults: UserDefaults
    private let key: String

    init(appID: Int, defaults: UserDefaults = .standard) {
        self.appID = appID
        self.defaults = defaults
        storeURL = URL(string: "https://apps.apple.com/app/id\(appID)")!
        key = "storeUpdate.\(appID)."
    }

    func dismiss() {
        guard let availableVersion else { return }
        defaults.set(availableVersion, forKey: key + "dismissed")
        self.availableVersion = nil
    }

    func check() async {
        guard let installed = Bundle.main.object(forInfoDictionaryKey: "CFBundleShortVersionString") as? String,
              let bundleID = Bundle.main.bundleIdentifier, !Task.isCancelled else { return }
        #if DEBUG
        if UserDefaults.standard.bool(forKey: "demoUpdate"), var next = Self.parts(installed) {
            next[2] += 1
            offer(next.map(String.init).joined(separator: "."), installed: installed)
            return
        }
        #endif
        #if !targetEnvironment(simulator)
        guard ProcessInfo.processInfo.environment["XCTestConfigurationFilePath"] == nil else { return }
        guard reserveCheck() else {
            offer(defaults.string(forKey: key + "version"), installed: installed)
            return
        }
        availableVersion = nil
        guard let storefront = await Storefront.current,
              let country = Self.countryCode(storefront.countryCode),
              let url = URL(string: "https://itunes.apple.com/lookup?id=\(appID)&country=\(country)") else { return }

        let config = URLSessionConfiguration.ephemeral
        config.httpCookieStorage = nil
        config.httpShouldSetCookies = false
        config.urlCredentialStorage = nil
        config.urlCache = nil
        config.timeoutIntervalForResource = 8
        let session = URLSession(configuration: config)
        defer { session.invalidateAndCancel() }
        guard let (data, response) = try? await session.data(from: url, delegate: NoRedirect()),
              (response as? HTTPURLResponse)?.statusCode == 200,
              let result = try? JSONDecoder().decode(Lookup.self, from: data).results.first,
              result.trackId == appID, result.bundleId == bundleID,
              Self.compatible(minimum: result.minimumOsVersion, system: ProcessInfo.processInfo.operatingSystemVersion)
        else { return }
        defaults.set(result.version, forKey: key + "version")
        offer(result.version, installed: installed)
        #endif
    }

    // Reserve before the first suspension so simultaneous scene activations share one attempt.
    func reserveCheck(now: Date = .now) -> Bool {
        if let last = defaults.object(forKey: key + "checked") as? Date,
           now.timeIntervalSince(last) < 86_400 { return false }
        defaults.set(now, forKey: key + "checked")
        defaults.removeObject(forKey: key + "version")
        return true
    }

    func offer(_ version: String?, installed: String) {
        guard let version, let latest = Self.parts(version), let local = Self.parts(installed),
              local.lexicographicallyPrecedes(latest),
              defaults.string(forKey: key + "dismissed").flatMap(Self.parts) != latest else {
            availableVersion = nil
            return
        }
        availableVersion = version
    }

    static func compatible(minimum: String, system: OperatingSystemVersion) -> Bool {
        guard let minimum = parts(minimum) else { return false }
        return ![system.majorVersion, system.minorVersion, system.patchVersion].lexicographicallyPrecedes(minimum)
    }

    private static func parts(_ value: String) -> [Int]? {
        let fields = value.split(separator: ".", omittingEmptySubsequences: false)
        guard (1...3).contains(fields.count) else { return nil }
        var result = [0, 0, 0]
        for (i, field) in fields.enumerated() {
            guard (1...9).contains(field.count), field.allSatisfy({ $0.isASCII && $0.isNumber }),
                  let number = Int(field) else { return nil }
            result[i] = number
        }
        return result
    }

    private struct Lookup: Decodable {
        let results: [App]
        struct App: Decodable {
            let trackId: Int
            let bundleId, version, minimumOsVersion: String
        }
    }

    private final class NoRedirect: NSObject, URLSessionTaskDelegate {
        nonisolated func urlSession(_ session: URLSession, task: URLSessionTask,
                                    willPerformHTTPRedirection response: HTTPURLResponse,
                                    newRequest request: URLRequest,
                                    completionHandler: @escaping @Sendable (URLRequest?) -> Void) {
            completionHandler(nil)
        }
    }

    /// StoreKit supplies ISO 3166 alpha-3, while Lookup expects alpha-2. Each pair is
    /// three letters followed by two, generated from ICU's ISO country codes.
    static func countryCode(_ storefront: String) -> String? {
        guard storefront.count == 3 else { return nil }
        let pairs = """
        ABWAW AFGAF AGOAO AIAAI ALAAX ALBAL ANDAD AREAE ARGAR ARMAM ASMAS ATAAQ ATFTF ATGAG AUSAU AUTAT AZEAZ
        BDIBI BELBE BENBJ BESBQ BFABF BGDBD BGRBG BHRBH BHSBS BIHBA BLMBL BLRBY BLZBZ BMUBM BOLBO BRABR BRBBB
        BRNBN BTNBT BVTBV BWABW CAFCF CANCA CCKCC CHECH CHLCL CHNCN CIVCI CMRCM CODCD COGCG COKCK COLCO COMKM
        CPVCV CRICR CRQCQ CUBCU CUWCW CXRCX CYMKY CYPCY CZECZ DEUDE DGADG DJIDJ DMADM DNKDK DOMDO DZADZ ECUEC
        EGYEG ERIER ESHEH ESPES ESTEE ETHET FINFI FJIFJ FLKFK FRAFR FROFO FSMFM GABGA GBRGB GEOGE GGYGG GHAGH
        GIBGI GINGN GLPGP GMBGM GNBGW GNQGQ GRCGR GRDGD GRLGL GTMGT GUFGF GUMGU GUYGY HKGHK HMDHM HNDHN HRVHR
        HTIHT HUNHU IDNID IMNIM INDIN IOTIO IRLIE IRNIR IRQIQ ISLIS ISRIL ITAIT JAMJM JEYJE JORJO JPNJP KAZKZ
        KENKE KGZKG KHMKH KIRKI KNAKN KORKR KWTKW LAOLA LBNLB LBRLR LBYLY LCALC LIELI LKALK LSOLS LTULT LUXLU
        LVALV MACMO MAFMF MARMA MCOMC MDAMD MDGMG MDVMV MEXMX MHLMH MKDMK MLIML MLTMT MMRMM MNEME MNGMN MNPMP
        MOZMZ MRTMR MSRMS MTQMQ MUSMU MWIMW MYSMY MYTYT NAMNA NCLNC NERNE NFKNF NGANG NICNI NIUNU NLDNL NORNO
        NPLNP NRUNR NZLNZ OMNOM PAKPK PANPA PCNPN PERPE PHLPH PLWPW PNGPG POLPL PRIPR PRKKP PRTPT PRYPY PSEPS
        PYFPF QATQA REURE ROURO RUSRU RWARW SAUSA SDNSD SENSN SGPSG SGSGS SHNSH SJMSJ SLBSB SLESL SLVSV SMRSM
        SOMSO SPMPM SRBRS SSDSS STPST SURSR SVKSK SVNSI SWESE SWZSZ SXMSX SYCSC SYRSY TCATC TCDTD TGOTG THATH
        TJKTJ TKLTK TKMTM TLSTL TONTO TTOTT TUNTN TURTR TUVTV TWNTW TZATZ UGAUG UKRUA UMIUM URYUY USAUS UZBUZ
        VATVA VCTVC VENVE VGBVG VIRVI VNMVN VUTVU WLFWF WSMWS XEAEA XICIC XKKXK YEMYE ZAFZA ZMBZM ZWEZW
        """
        return pairs.split(whereSeparator: { $0.isWhitespace })
            .first { $0.hasPrefix(storefront) }.map { String($0.suffix(2)) }
    }
}
