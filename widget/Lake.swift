import SwiftUI
import WidgetKit

struct LakeEntry: TimelineEntry {
  let date: Date
  let rings: Int
}

struct LakeTimeline: TimelineProvider {
  func placeholder(in context: Context) -> LakeEntry { LakeEntry(date: Date(), rings: 0) }
  func getSnapshot(in context: Context, completion: @escaping (LakeEntry) -> Void) {
    completion(placeholder(in: context))
  }
  func getTimeline(in context: Context, completion: @escaping (Timeline<LakeEntry>) -> Void) {
    let now = Date()
    var entries = [LakeEntry(date: now, rings: 0)]
    if let group = Bundle.main.object(forInfoDictionaryKey:"LakeGroup") as? String,
       let file = FileManager.default.containerURL(forSecurityApplicationGroupIdentifier:group)?.appendingPathComponent("ripple"),
       let start = try? file.resourceValues(forKeys:[.contentModificationDateKey]).contentModificationDate {
      if now.timeIntervalSince(start) < 600 {
        entries = [LakeEntry(date:now,rings:3),LakeEntry(date:start.addingTimeInterval(600),rings:0)]
      } else { try? FileManager.default.removeItem(at:file) }
    }
    completion(Timeline(entries:entries,policy:.never))
  }
}

@main
struct LakeWidget: Widget {
  var body: some WidgetConfiguration {
    StaticConfiguration(kind:"Lake",provider:LakeTimeline()) { entry in
      GeometryReader { frame in
        ForEach(0..<entry.rings,id: \.self) { i in
          Ellipse().stroke(Color.white.opacity(0.75-Double(i)*0.17),lineWidth:1)
            .frame(width:44+CGFloat(i)*28,height:7+CGFloat(i)*6)
            .position(x:frame.size.width/2,y:frame.size.height*0.77)
        }
      }
      .containerBackground(for:.widget) {
        GeometryReader { frame in
          if let file = Bundle.main.url(forResource:"dream-lake",withExtension:"jpg"),
             let lake = UIImage(contentsOfFile:file.path) {
            Image(uiImage:lake).resizable().scaledToFill()
              .frame(width:frame.size.width,height:frame.size.height,alignment:.top).clipped()
          }
        }
      }
      .widgetURL(URL(string:"unrush:///other-side"))
      .accessibilityLabel("The Other Side")
    }.configurationDisplayName("The Other Side")
      .description("A quiet lake. Tap to visit.")
      .supportedFamilies([.systemSmall]).contentMarginsDisabled()
  }
}
