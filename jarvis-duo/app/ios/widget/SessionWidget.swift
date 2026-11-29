import CoreText
import Foundation
import SwiftUI
import WidgetKit

private let widgetKind = "JarvisDuoSession"
private let groupName = "group.com.jarvis.duo.session"

private struct SessionSummary: Codable {
    let title: String
    let state: String
    let line: String
    let step: String?
    let startedAt: TimeInterval?
    let updatedAt: TimeInterval?

    static let preview = SessionSummary(title: "贾维斯 · 手机语音", state: "working", line: "正在执行当前回合",
                                        step: "读取设备状态", startedAt: nil, updatedAt: nil)
    static let empty = SessionSummary(title: "贾维斯 · 手机语音", state: "offline", line: "打开贾维斯连接电脑",
                                      step: nil, startedAt: nil, updatedAt: nil)
    var offline: SessionSummary {
        SessionSummary(title: title, state: "offline", line: "连不上 HOME-PC",
                       step: nil, startedAt: nil, updatedAt: updatedAt)
    }
}

private struct WidgetAccess: Decodable {
    let base: URL
    let key: String
    let threadId: String
}

private func sharedContainer() -> URL? {
    let fm = FileManager.default
    if let url = fm.containerURL(forSecurityApplicationGroupIdentifier: groupName) { return url }
    // Impactor appends the signing team's ID to shared app group identifiers.
    guard let profile = Bundle.main.url(forResource: "embedded", withExtension: "mobileprovision"),
          let bytes = try? Data(contentsOf: profile),
          let begin = bytes.range(of: Data("<?xml".utf8)),
          let end = bytes.range(of: Data("</plist>".utf8), in: begin.lowerBound..<bytes.endIndex),
          let plist = try? PropertyListSerialization.propertyList(from: bytes[begin.lowerBound..<end.upperBound],
                                                                  format: nil) as? [String: Any],
          let groups = (plist["Entitlements"] as? [String: Any])?["com.apple.security.application-groups"] as? [String]
    else { return nil }
    return groups.first { $0.hasPrefix(groupName + ".") }
        .flatMap { fm.containerURL(forSecurityApplicationGroupIdentifier: $0) }
}

private struct SessionEntry: TimelineEntry {
    let date: Date
    let summary: SessionSummary
}

private struct SessionProvider: TimelineProvider {
    func placeholder(in context: Context) -> SessionEntry {
        SessionEntry(date: .now, summary: .preview)
    }

    func getSnapshot(in context: Context, completion: @escaping (SessionEntry) -> Void) {
        completion(SessionEntry(date: .now, summary: context.isPreview ? .preview : cachedSummary()))
    }

    func getTimeline(in context: Context, completion: @escaping (Timeline<SessionEntry>) -> Void) {
        let cached = cachedSummary()
        Task {
            let summary = await remoteSummary() ?? cached
            let now = Date()
            let next = now.addingTimeInterval(summary.state == "working" ? 15 * 60 : 30 * 60)
            completion(Timeline(entries: [SessionEntry(date: now, summary: summary)], policy: .after(next)))
        }
    }

    private func cachedSummary() -> SessionSummary {
        guard let directory = sharedContainer(),
              let bytes = try? Data(contentsOf: directory.appendingPathComponent("session.json")),
              let summary = try? JSONDecoder().decode(SessionSummary.self, from: bytes) else { return .empty }
        if let updatedAt = summary.updatedAt, Date().timeIntervalSince1970 - updatedAt > 3600 {
            return summary.offline
        }
        return summary
    }

    private func remoteSummary() async -> SessionSummary? {
        guard let directory = sharedContainer(),
              let bytes = try? Data(contentsOf: directory.appendingPathComponent("access.json")),
              let access = try? JSONDecoder().decode(WidgetAccess.self, from: bytes),
              access.base.scheme == "https", access.base.host?.hasSuffix(".trycloudflare.com") == true,
              var url = URLComponents(url: access.base.appendingPathComponent("api/widget/status"),
                                      resolvingAgainstBaseURL: false) else { return nil }
        if !access.threadId.isEmpty { url.queryItems = [URLQueryItem(name: "threadId", value: access.threadId)] }
        guard let endpoint = url.url else { return nil }
        var request = URLRequest(url: endpoint, cachePolicy: .reloadIgnoringLocalCacheData, timeoutInterval: 8)
        request.setValue("Bearer " + access.key, forHTTPHeaderField: "Authorization")
        do {
            let (data, response) = try await URLSession.shared.data(for: request)
            guard (response as? HTTPURLResponse)?.statusCode == 200 else { return cachedSummary().offline }
            return try JSONDecoder().decode(SessionSummary.self, from: data)
        } catch {
            return cachedSummary().offline
        }
    }
}

private func color(_ rgb: UInt32) -> Color {
    Color(red: Double((rgb >> 16) & 255) / 255, green: Double((rgb >> 8) & 255) / 255,
          blue: Double(rgb & 255) / 255)
}

private let cyan = color(0x5ef2e0)
private let amber = color(0xffc94d)
private let ink = color(0xf4ecd8)
private let pink = color(0xff5e8a)
private let dim = color(0x8f88bd)

private enum WidgetFonts {
    static let family: [Int: String] = {
        var names: [Int: String] = [:]
        for size in [8, 12] {
            guard let url = Bundle.main.url(forResource: "fp(size)", withExtension: "ttf"),
                  let provider = CGDataProvider(url: url as CFURL),
                  let font = CGFont(provider), let name = font.postScriptName else { continue }
            CTFontManagerRegisterFontsForURL(url as CFURL, .process, nil)
            names[size] = name as String
        }
        return names
    }()

    static func pixel(_ design: Int, _ size: CGFloat) -> Font {
        if let name = family[design] { return .custom(name, fixedSize: size) }
        return .system(size: size, design: .monospaced)
    }
}

private struct PixelSprite: View {
    let rows: [String]
    let palette: [Character: Color]

    var body: some View {
        Canvas { context, size in
            let height = rows.count
            let width = rows.first?.count ?? 1
            let scale = min(size.width / CGFloat(width), size.height / CGFloat(height))
            for (y, row) in rows.enumerated() {
                for (x, value) in row.enumerated() {
                    if let fill = palette[value] {
                        let pixel = CGRect(x: CGFloat(x) * scale, y: CGFloat(y) * scale, width: scale, height: scale)
                        context.fill(Path(pixel), with: .color(fill))
                    }
                }
            }
        }
        .accessibilityHidden(true)
    }
}

private struct SessionPanel: View {
    let entry: SessionEntry
    var summary: SessionSummary { entry.summary }
    var status: String {
        switch summary.state {
        case "working": return "STATUS · WORKING"
        case "done": return "JARVIS"
        case "offline": return "STATUS · OFFLINE"
        default: return "STATUS · READY"
        }
    }
    var elapsed: String {
        guard summary.state == "working", let startedAt = summary.startedAt, startedAt > 0 else { return "" }
        let seconds = max(0, Int((summary.updatedAt ?? entry.date.timeIntervalSince1970) - startedAt))
        return String(format: "已用 %d:%02d · ", seconds / 60, seconds % 60)
    }

    var robot: [String] {
        var rows = [
            ".......yy.......", "........k.......", "..kkkkkkkkkkkk..", ".kssssssssssssk.", ".ksddddddddddsk.",
            ".ksdccddddccdsk.", ".ksdccddddccdsk.", ".ksddddddddddsk.", ".ksddpddddpddsk.", ".ksdddppppdddsk.",
            ".ksddddddddddsk.", ".kssssssssssssk.", "..kkkkkkkkkkkk..", "....kssssssk....", "...kkkkkkkkkk...",
        ]
        if summary.state == "working" {
            rows[8] = ".ksddddddddddsk."
            rows[9] = ".ksddppppppddsk."
        } else if summary.state == "offline" {
            rows[5] = ".ksdcdcddcdcdsk."
            rows[6] = ".ksddcddddcddsk."
            rows[8] = ".ksddddddddddsk."
        }
        return rows
    }

    var body: some View {
        VStack(alignment: .leading, spacing: 10) {
            HStack(spacing: 5) {
                PixelSprite(rows: ["..k..", ".kck.", "kccck", ".kck.", "..k.."], palette: ["k": pink, "c": amber])
                    .frame(width: 15, height: 15)
                (Text("JARVIS").foregroundColor(ink) + Text(".DUO").foregroundColor(pink)).font(WidgetFonts.pixel(8, 15))
                Spacer(minLength: 5)
                HStack(alignment: .bottom, spacing: 2) {
                    ForEach([4, 6, 9, 12], id: \.self) { height in
                        Rectangle().fill(summary.state == "offline" ? color(0x5d5790) : color(0x7cf27c))
                            .frame(width: 3, height: CGFloat(height))
                    }
                }
                Text(summary.state == "offline" ? "OFFLINE" : "LINK ▸ HOME-PC")
                    .font(WidgetFonts.pixel(8, 11))
                    .foregroundStyle(summary.state == "offline" ? color(0xff4d5e) : color(0x7cf27c))
            }
            HStack(spacing: 12) {
                PixelSprite(rows: robot, palette: ["k": color(0x0b0a14), "s": color(0xd8cff0), "d": color(0x1b2a4a),
                                                  "c": cyan, "p": pink, "y": amber])
                    .frame(width: 56, height: 52.5)
                VStack(alignment: .leading, spacing: 4) {
                    Text(status).font(WidgetFonts.pixel(8, 11))
                        .padding(.horizontal, summary.state == "done" ? 4 : 0)
                        .padding(.vertical, summary.state == "done" ? 2 : 0)
                        .foregroundStyle(summary.state == "done" ? color(0x120f22) : cyan)
                        .background(summary.state == "done" ? cyan : .clear)
                    Text(summary.title).font(WidgetFonts.pixel(12, 15)).foregroundStyle(ink).privacySensitive()
                    Text(summary.line).font(WidgetFonts.pixel(12, 14)).foregroundStyle(ink).privacySensitive()
                    if summary.state == "working", let step = summary.step {
                        HStack(spacing: 5) {
                            Text("QUEST").font(WidgetFonts.pixel(8, 10)).padding(3)
                                .foregroundStyle(.white).background(color(0x9b6bff))
                            Text(step).font(WidgetFonts.pixel(12, 11)).foregroundStyle(amber).privacySensitive()
                        }
                    }
                    if let timestamp = summary.updatedAt {
                        (Text(elapsed + (summary.state == "offline" ? "上次更新于 " : "更新于 ")) +
                         Text(Date(timeIntervalSince1970: timestamp), style: .time))
                            .font(WidgetFonts.pixel(12, 11)).foregroundStyle(dim)
                    }
                }
                .lineLimit(1)
                .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .leading)
                .padding(.horizontal, 10)
                .background {
                    Rectangle().fill(color(0x141d38))
                        .overlay(Rectangle().strokeBorder(cyan, lineWidth: 2))
                        .background(alignment: .leading) {
                            Rectangle().fill(cyan).frame(width: 8, height: 8).offset(x: -7, y: -15)
                        }
                        .shadow(color: .black, radius: 0, x: 3, y: 3)
                }
            }
        }
        .padding(12)
        .containerBackground(for: .widget) {
            ZStack {
                RadialGradient(colors: [color(0x2b2160), color(0x0e0c1a)], center: .top, startRadius: 0, endRadius: 230)
                Canvas { context, size in
                    var dots = Path()
                    for x in stride(from: CGFloat(0), to: size.width, by: 9) {
                        for y in stride(from: CGFloat(0), to: size.height, by: 9) {
                            dots.addEllipse(in: CGRect(x: x, y: y, width: 2, height: 2))
                        }
                    }
                    context.fill(dots, with: .color(.white.opacity(0.05)))
                    var scanlines = Path()
                    for y in stride(from: CGFloat(0), to: size.height, by: 3) {
                        scanlines.addRect(CGRect(x: 0, y: y, width: size.width, height: 1))
                    }
                    context.fill(scanlines, with: .color(.black.opacity(0.12)))
                }
                .accessibilityHidden(true)
            }
        }
    }
}

@main
struct JarvisSessionWidget: Widget {
    var body: some WidgetConfiguration {
        StaticConfiguration(kind: widgetKind, provider: SessionProvider()) { SessionPanel(entry: $0) }
            .configurationDisplayName("贾维斯会话")
            .description("查看当前会话的进度和连接状态。")
            .supportedFamilies([.systemMedium])
            .contentMarginsDisabled()
    }
}
