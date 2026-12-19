# 0004 · Optional expression and paper boat storage

The owner requested five interactive releases and optional drawing in Set something down. This extends the text-only input described in the original R04 flow. The exercise can end with no content. Neither its gestures nor its closing screen write a thought or a rating. Existing direct Waiting Room editing and Close my day keep their explicit save actions.

The only new write path is Paper boat → Keep in Waiting Room → Save thought. A drawing counts as content. Schema 2 adds a nullable JSON drawing to the existing encrypted thought row in a transaction. Existing rows keep their identifiers, dates and text. Drawing-only boats receive the editable label “Drawing” to preserve the original nonempty text constraint. Coordinates are bounded integers normalized to the sketch surface, with no timestamps, pressure samples or device identifiers. A sketch contains at most 64 strokes and 1,200 points. No image files or temporary exports are created.

Unsaved work exists in the foreground component tree. It is discarded on exit or backgrounding. The artwork can display a short inscription during the release and clears it after the fade. A saved drawing is visible in the detail view, survives text edits and is removed with its thought. A gesture always has a button alternative. Reduced Motion skips the transition.
