import Foundation

/// Mêmes destinations externes que la version Android.
enum ExternalLinks {
    static func allowed(_ url: URL) -> Bool {
        guard url.absoluteString.count <= 2000, url.scheme == "https", url.port == nil,
              url.user == nil, url.password == nil, url.fragment == nil,
              let parts = URLComponents(url: url, resolvingAgainstBaseURL: false) else { return false }
        let items = parts.queryItems ?? []
        let names = items.map(\.name).sorted()
        let path = parts.percentEncodedPath
        func value(_ key: String) -> String { items.first { $0.name == key }?.value ?? "" }
        func matches(_ text: String, _ pattern: String) -> Bool {
            text.range(of: "^(?:" + pattern + ")$", options: .regularExpression) != nil
        }
        func search(_ key: String) -> Bool {
            let q = value(key)
            return names == [key] && !q.trimmingCharacters(in: .whitespaces).isEmpty && q.count <= 400
        }
        switch url.host {
        case "www.getyourguide.com": return path == "/s/" && search("q")
        case "www.viator.com": return path == "/searchResults/all" && search("text")
        case "www.google.com": return path == "/search" && search("q")
        case "www.booking.com":
            return path == "/searchresults.html"
                && names == ["checkin", "checkout", "group_adults", "group_children", "no_rooms", "ss"]
                && value("ss").count <= 400
                && matches(value("checkin"), "\\d{4}-\\d{2}-\\d{2}") && matches(value("checkout"), "\\d{4}-\\d{2}-\\d{2}")
                && matches(value("group_adults"), "[1-9]|1[0-9]|20") && value("group_children") == "0"
                && matches(value("no_rooms"), "[1-9]|10")
        case "www.openstreetmap.org":
            return parts.query == nil && (path == "/copyright" || matches(path, "/(node|way|relation)/[0-9]+"))
        case "fr.wikipedia.org", "en.wikipedia.org":
            return path == "/" && names == ["curid"] && matches(value("curid"), "[0-9]+")
        default: return false
        }
    }
}
