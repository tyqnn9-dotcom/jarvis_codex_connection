import Foundation
import WidgetKit

@objc(DuoWidgetReload)
final class DuoWidgetReload: NSObject {
    @objc static func reload() {
        WidgetCenter.shared.reloadTimelines(ofKind: "JarvisDuoSession")
    }
}
