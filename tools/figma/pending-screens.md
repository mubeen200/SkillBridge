# Captured but not yet rendered

These three screens were extracted from the live app, then Figma's Starter-plan MCP limit stopped the render call.

Render each block with the stored renderer:

```js
const render = eval('(' + figma.root.getSharedPluginData('skillbridge','renderer') + ')');
await render(figma, { name, tab, x, y, data });
```

## Session Details: tab `Sessions`, x 490, y 1100
```
0|div|0,0,390,969|bg#f5f6f8
1|header|0,0,390,44|bg#f5f6f8|fixed
2|svg|8,7,30,30|svg:chevron-left:#0a6c67:2.2
2|span|36,9,35,26|t:17/400/#0a6c67/25.5/c|"Back"
2|h1|139,9,112,26|t:17/600/#0f172a/25.5/c|"Session Details"
1|img|163,64,64,64|bd#0f172a/0.08~1|r999|img:photo-1500648767791-00dcc994a43e|clip
1|h2|16,136,358,62|t:24/700/#0f172a/31.2/c|"Beginner Python for Everyday Automation"
1|p|129,206,133,23|t:15/400/#5b6779/22.5/c|"You teach Bilal Khan"
1|span|130,237,130,28|bg#fef3c7|bd#b45309~1|r999
2|svg|143,244,14,14|svg:clock:#b45309:2.5
2|span|163,242,84,18|t:12/600/#b45309/18/c|"Needs wrap-up"
1|p|16,289,358,23|t:15/400/#5b6779/22.5/|"Did your session with Bilal happen?"
1|button|16,323,174,52|bg#ffffff|bd#0a6c67~1|r999|t:15/600/#0a6c67/18.75/c|"Didn’t happen"
1|button|200,323,174,52|bg#0a6c67|bd#0a6c67~1|r999|shadow
2|svg|233,340,18,18|svg:check:#ffffff:2
2|span|259,340,82,19|t:15/600/#ffffff/18.75/c|"It happened"
1|dl|16,399,358,235|bg#ffffff|r16|clip
2|dt|32,411,326,20|t:13/400/#5b6779/19.5/|"Format"
2|dd|32,433,326,24|t:16/400/#0f172a/24/|"Online · 45 min"
2|div|16,469,358,71|bd#0f172a/0.08~1t
3|dt|32,482,326,20|t:13/400/#5b6779/19.5/|"Accessibility and communication"
3|dd|32,503,326,24|t:16/400/#0f172a/24/|"Text-Chat Friendly • Captioned Video"
2|div|16,539,358,95|bd#0f172a/0.08~1t
3|dt|32,552,326,20|t:13/400/#5b6779/19.5/|"Note from Bilal"
3|dd|32,574,326,48|t:16/400/#0f172a/24/|"Complete beginner to coding, excited to swap for guitar!"
1|h3|16,658,358,20|t:13/600/#5b6779/19.5/|"YOUR SWAP"
2|svg|20,661,14,14|svg:arrow-left-right:#e45745:2
1|ul|16,685,358,186|bg#ffffff|r16|clip
2|span|32,697,326,20|t:13/400/#5b6779/19.5/|"You teach"
2|span|32,719,326,24|t:16/600/#0f172a/24/|"Beginner Python for Everyday Automation"
2|span|32,745,326,21|t:14/400/#0f172a/21/|"Fri, Dec 4, 7:30 PM"
2|li|16,778,358,94|bd#0f172a/0.08~1t
3|span|32,791,238,20|t:13/400/#5b6779/19.5/|"You learn"
3|span|32,812,238,24|t:16/600/#0f172a/24/|"Acoustic Guitar Basics"
3|span|32,838,238,21|t:14/400/#0f172a/21/|"Tue, Dec 15, 5:30 PM"
3|button|282,803,76,44|bg#e6f5f3|r999|t:14/600/#0a6c67/21/c|"Change"
1|section|16,895,358,54|bg#ffffff|bd#0f172a/0.08~1|r20|shadow|clip
2|svg|33,913,19,19|svg:message-square:#0a6c67:2
2|span|64,910,263,24|t:16/500/#0f172a/24/|"Message Bilal"
2|svg|339,913,18,18|svg:chevron-right:#5b6779:2
```

## Reschedule: no tab, x 980, y 1100
```
1|header|0,0,390,44|bg#f5f6f8|fixed
2|svg|8,7,30,30|svg:chevron-left:#0a6c67:2.2
2|span|36,9,35,26|t:17/400/#0a6c67/25.5/c|"Back"
2|h1|152,9,85,26|t:17/600/#0f172a/25.5/c|"Reschedule"
1|h2|32,68,91,20|t:13/400/#5b6779/19.5/|"CURRENT TIME"
1|div|16,100,358,65|bg#ffffff|bd#0f172a/0.08~1|r20|shadow
2|p|33,113,324,22|t:15/400/#0f172a/21.75/|"Fri, Dec 4, 7:30 PM"
2|p|33,135,324,17|t:13/500/#5b6779/16.9/|"Beginner Python for Everyday Automation"
1|h2|32,189,63,20|t:13/400/#5b6779/19.5/|"NEW TIME"
1|div|16,221,358,187|bg#ffffff|bd#0f172a/0.08~1|r20|shadow|clip
2|p|33,238,324,20|t:13/400/#5b6779/19.5/|"December · times in GMT+5"
2|button|33,269,60,60|bg#0a6c67|bd#0a6c67~1|r16
3|span|53,278,20,17|op0.80|t:11/600/#ffffff/16.5/c|"TUE"
3|span|52,295,23,25|t:20/700/#ffffff/25/c|"15"
2|button|101,269,60,60|bg#ffffff|bd#0f172a/0.08~1|r16
3|span|120,278,22,17|op0.80|t:11/600/#0f172a/16.5/c|"THU"
3|span|120,295,23,25|t:20/700/#0f172a/25/c|"17"
2|button|169,269,60,60|bg#ffffff|bd#0f172a/0.08~1|r16
3|span|190,278,19,17|op0.80|t:11/600/#0f172a/16.5/c|"SAT"
3|span|188,295,23,25|t:20/700/#0f172a/25/c|"19"
2|button|237,269,60,60|bg#ffffff|bd#0f172a/0.08~1|r16
3|span|257,278,20,17|op0.80|t:11/600/#0f172a/16.5/c|"TUE"
3|span|256,295,23,25|t:20/700/#0f172a/25/c|"22"
2|button|305,269,60,60|bg#ffffff|bd#0f172a/0.08~1|r16
3|span|324,278,22,17|op0.80|t:11/600/#0f172a/16.5/c|"THU"
3|span|324,295,23,25|t:20/700/#0f172a/25/c|"24"
2|button|33,343,158,48|bg#0a6c67|bd#0a6c67~1|r12
3|svg|73,359,15,15|svg:clock:#ffffff:2
3|span|96,355,55,23|t:15/600/#ffffff/22.5/c|"5:30 PM"
2|button|199,343,158,48|bg#ffffff|bd#0f172a/0.08~1|r12
3|svg|239,359,15,15|svg:clock:#0f172a:2
3|span|262,355,55,23|t:15/600/#0f172a/22.5/c|"7:30 PM"
1|h2|32,432,133,20|t:13/400/#5b6779/19.5/|"MESSAGE (OPTIONAL)"
1|div|16,464,358,104|bg#ffffff|bd#0f172a/0.08~1|r20|shadow|clip
2|textarea|17,465,356,96|bg#ffffff|r20|t:16/400/#0f172a/24//ph|"Why this time works better"
1|div|16,715,358,70|bg#f5f6f8/0.8|bd#3c3c43/0.18~1|r28|blur|shadow|fixed
2|button|25,724,340,52|bg#0a6c67|bd#0a6c67~1|r999|shadow|t:15/600/#ffffff/18.75/c|"Send new time"
```

## Leave a Review: no tab, x 1470, y 1100
```
1|header|0,0,390,44|bg#f5f6f8|fixed
2|svg|8,7,30,30|svg:chevron-left:#0a6c67:2.2
2|span|36,9,35,26|t:17/400/#0a6c67/25.5/c|"Back"
2|h1|138,9,113,26|t:17/600/#0f172a/25.5/c|"Leave a Review"
1|form|16,64,358,580|bg#ffffff|bd#0f172a/0.08~1|r20|shadow
2|img|37,85,52,52|bd#0f172a/0.08~1|r999|img:photo-1573496359142-b8d87734a5a2|clip
2|h2|101,91,195,23|t:18/600/#0f172a/23.4/|"Amina Tariq"
2|p|101,114,195,17|t:13/500/#5b6779/16.9/|"Practical Figma & UI Foundations"
2|h3|37,157,316,21|t:16/600/#0f172a/20.8/|"How was your session?"
2|svg|46,195,30,30|svg:star:#0f172a:1.75
2|svg|98,195,30,30|svg:star:#0f172a:1.75
2|svg|150,195,30,30|svg:star:#0f172a:1.75
2|svg|202,195,30,30|svg:star:#0f172a:1.75
2|svg|254,195,30,30|svg:star:#0f172a:1.75
2|p|37,242,316,21|t:14/400/#5b6779/21/|"Tap a star to rate"
2|h3|37,283,316,21|t:16/600/#0f172a/20.8/|"What stood out?"
2|button|37,312,71,42|bg#ffffff|bd#0f172a/0.08~1|r999|t:13/500/#0f172a/19.5/c|"Patient"
2|button|116,312,138,42|bg#ffffff|bd#0f172a/0.08~1|r999|t:13/500/#0f172a/19.5/c|"Clear explanations"
2|button|37,362,158,42|bg#ffffff|bd#0f172a/0.08~1|r999|t:13/500/#0f172a/19.5/c|"Accessible & inclusive"
2|button|203,362,113,42|bg#ffffff|bd#0f172a/0.08~1|r999|t:13/500/#0f172a/19.5/c|"Well prepared"
2|button|37,412,105,42|bg#ffffff|bd#0f172a/0.08~1|r999|t:13/500/#0f172a/19.5/c|"Good pacing"
2|label|37,474,316,21|t:14/600/#0f172a/21/|"Share a few kind words"
2|textarea|37,501,316,122|bg#eceef2|r12|t:16/400/#0f172a/24//ph|"What helped you most during this session?"
1|div|16,715,358,70|bg#f5f6f8/0.8|bd#3c3c43/0.18~1|r28|blur|shadow|fixed
2|button|25,724,340,52|bg#0a6c67|bd#0a6c67~1|r999|shadow|op0.50|t:15/600/#ffffff/18.75/c|"Choose a rating"
```
