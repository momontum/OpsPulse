'use strict';
// Original short drills, not full exam sections. Keep group and item indices stable.
// Rows: passage or recording, prompt, key, distractors, explanation.
const coachBank=[
 ['听清最终安排','先记下原计划，再听 but、instead 和最后确认的时间。',[
 ["We planned to meet at nine, but the first bus won't get me there until ten past nine. Let's meet twenty minutes after I arrive.","When will they meet?","9:30","9:00","9:10","9:10 是到站时间，约见时间还要加 20 分钟。"],
 ["The talk is still in the main hall. The book sale, however, has moved from the garden to the library because of the rain.","Where will the books be sold?","In the library","In the main hall","In the garden","main hall 对应讲座。书展从花园移到图书馆，听清 from 和 to。"],
 ["I usually cycle to work. My bike is at the repair shop, though, and the buses are on strike. My neighbour has offered me a lift this morning.","How will the speaker get to work today?","By car","By bike","By bus","usually 说的是平时。give someone a lift 表示开车捎人一程。"],
 ["I'd like to order twelve red folders. Actually, make that ten red ones and two blue ones. The total stays the same.","How many red folders does the speaker want?","Ten","Two","Twelve","make that 引出修改。十二是总数，其中红色十个。"],
 ["The class won't start on Monday as printed. The teacher returns on Tuesday and the first lesson will be the following day.","When is the first class?","Wednesday","Monday","Tuesday","周二是老师回来的日期，the following day 指周三。"],
 ["We used to collect parcels at the front desk. From today, please use the lockers near the side door. The post room is for staff only.","Where should visitors pick up parcels now?","By the side door","At the front desk","In the post room","used to 指过去，from today 引出新安排，邮务室仅限员工。"]
 ]],
 ['辨别说话意图','从说话人遇到的困难倒推希望对方做什么，留意委婉请求。',[
 ["I'm trying to finish this report. Would you mind taking that call in the hall?","What does the speaker want the listener to do?","Talk somewhere else","Check the report","Call back tomorrow","would you mind 后面才是请求内容，地点 in the hall 是关键。"],
 ["Thank you for asking me to dinner on Saturday. I'm working late that night. Could we do Sunday instead?","What is the speaker doing?","Suggesting another date","Accepting Saturday's invitation","Asking for more work","先致谢并不等于接受。Sunday instead 表示改约。"],
 ["You've been standing all morning. Why don't you take my seat while I get us some tea?","What is the speaker offering?","A place to sit","A ticket for a show","A job serving tea","站了整个上午是背景。take my seat 是让座。"],
 ["I know the train costs a little more, but think of the two hours we'd save. We could be home before dark.","What is the speaker trying to do?","Recommend travelling by train","Complain about a late train","Find a cheaper ticket","but 后强调节省时间，说明说话人在劝对方坐火车。"],
 ["I'm sorry about the muddy floor. I came in through the garden without changing my shoes. I'll clean it up now.","Why does the speaker mention the shoes?","To explain the mess","To ask for a new pair","To suggest a walk","开头道歉、结尾承诺打扫，鞋子说明地面弄脏的原因。"],
 ["Before you sign that form, have another look at the spelling of your street name. I think there's a letter missing.","What does the speaker advise?","Check the address","Change the date","Send the form by post","street name 属于地址，a letter missing 在这里指少了一个字母。"]
 ]],
 ['提取数字','预读空格后的单位，区分总数、折后价和剩余量。',[
 ["The museum normally charges twenty dollars. With a student card, you pay just twelve dollars. Children under five enter free.","Student ticket: $ ____","12/twelve","student card 对应 twelve。20 是原价，5 是年龄。"],
 ["Our morning group can take thirty people. Eighteen have already booked, so there are twelve places left.","People already booked: ____","18/eighteen","already booked 对应 eighteen。不要填剩余名额。"],
 ["The coach stops here for fifteen minutes. The next stop will be longer, about forty minutes.","Length of this stop: ____ minutes","15/fifteen","here 限定当前这站，forty 是下一站的停留时间。"],
 ["The apartment is on the seventh floor of a building with sixteen floors. Take the second lift on the right.","Floor of the apartment (number): ____","7/seven/7th/seventh","seventh 对应公寓楼层，16 是总层数，second 是电梯顺序。"],
 ["For each table we need eight chairs. We have nine tables but only six umbrellas.","Chairs per table: ____","8/eight","per table 是 each table 的改写，数字 eight 修饰 chairs。"],
 ["The course lasts fourteen weeks including a two-week break. There will be twelve weeks of teaching.","Total course length including the break: ____ weeks","14/fourteen","including the break 要把假期算进去，12 只指授课周数。"]
 ]],
 ['抓取关键词','先预测词性和类别。写完再核对拼写与单复数。',[
 ["Lunch and water are provided. Please bring a towel, as we won't have any at the pool.","Each swimmer needs to bring a ____.","towel","bring 后的 towel 是需自带的毛巾。午餐和水由主办方提供。"],
 ["For safety, leave your bags in a locker. Keep your ticket with you, as you'll need it at the exit.","You must show your ____ when leaving.","ticket","when leaving 对应 at the exit。your 后填随身保留的票。"],
 ["The first part of the walk follows the river. We'll stop for lunch under the old bridge before entering the forest.","Lunch will be under a ____.","bridge","under 后面的地点是 bridge。river 和 forest 对应路线。"],
 ["You can borrow books with a library card. To get your first card, please bring your passport to the front desk.","Document needed for a first card: ____","passport","办卡需要 passport，借书才使用 card。注意双写 s。"],
 ["Don't send your application by email. Please print it and put it in the box beside the stairs.","The box is next to the ____.","stairs","next to 与 beside 同义。stairs 表示一段楼梯，保留词尾 s。"],
 ["The event opens on Friday evening with a film. The writing workshop takes place on Sunday morning, after Saturday's concert.","Day of the writing workshop: ____","Sunday","问的是写作活动。Friday 是电影，Saturday 是音乐会。"]
 ]],
 ['证据与推断','找出支撑结论的句子。排除把可能写成一定的选项。',[
 ["The library tried opening an hour earlier for a month. Very few people came before eight, but every seat was taken at closing time. Next month it will return to its usual opening time and stay open later.","Why will the library change its hours again?","Demand seems higher in the evening.","Staff refuse to work in the morning.","Readers have asked for more books.","早到者少，闭馆时座无虚席。两条证据支持晚间需求高，文中没谈员工意愿。"],
 ["Amir kept a diary in English but rarely showed it to anyone. When his cousin moved abroad, he began sending her short letters. He now checks his grammar more carefully because someone else reads his words.","What changed Amir's approach to writing?","Having a real reader","Starting a new course","Moving overseas himself","最后一句 because 直接说明原因。搬去国外的是表亲。"],
 ["An online shop began showing photos of its shirts on people of different heights. Sales stayed almost unchanged, yet fewer customers sent shirts back because they were too long or too short.","What did the photos probably help shoppers do?","Judge how a shirt would fit","Find lower prices","Buy more shirts each month","退货原因和衣长有关，销量几乎没有变化。fit 对应长短是否合适。"],
 ["The notice at the gate asks visitors to walk their bikes through the market. On the other side, a sign tells them they may ride again.","What can cyclists do in the market?","Push their bikes beside them.","Ride if they go slowly.","Enter only without a bike.","walk a bike 指推车步行，ride again 也说明市场内要下车。"],
 ["When the town planted trees in the square, shop owners feared the leaves would hide their signs. A year later, several asked for benches under the trees, where customers often stopped to rest.","What can we infer about some shop owners?","They now see a benefit in the trees.","They want all the trees removed.","They have stopped using shop signs.","最初担心遮挡，后来主动提出树下放长椅，表明态度有转变。"],
 ["Nora used to read every word of a report before looking at its charts. Now she looks at the headings and charts first, then reads the paragraphs that explain unexpected figures.","What does Nora now do differently?","She reads selectively.","She ignores unusual results.","She avoids reading paragraphs.","先看概况再挑解释异常数字的段落，属于选择性阅读。她仍读段落。"]
 ]],
 ['概括主旨','比较开头的问题和结尾的结果，选能覆盖全文的表述。',[
 ["At our café, new workers used to learn by watching the manager. During busy hours she had little time to explain. Now each new worker spends a week with an experienced partner. Mistakes are down, and the manager can focus on customers.","What is the passage mainly about?","A better way to train new staff","Why the café needs a new manager","How customers choose a café","前半段说旧培训方式的困难，后半段是搭档培训的效果，主线是培训。"],
 ["Before moving house, I gave away most of my books. I expected to miss them. Instead, I began using the public library, met a reading group there and discovered writers I had never heard of.","Which title fits best?","Fewer Books at Home, More to Read","How to Move a Library","The Cost of Buying Books","书变少是起点，接触更多作者是结果。标题应同时概括两者。"],
 ["An empty bus seat may look wasteful. Yet a quiet late bus lets hospital staff get home, and it gives shop workers a reason to leave their cars at home in the morning. Passenger numbers tell only part of the story.","What is the writer's point?","A little-used service can still be valuable.","All night buses should be free.","Hospitals should run public transport.","两个例子都支持末句。文中没有讨论免费，也没有建议医院办公交。"],
 ["To repair a chair, I watched a five-minute video three times. I still held the tool the wrong way. A neighbour noticed and corrected me at once. The video showed the job well, but it couldn't see what I was doing.","What does the writer stress?","The value of personal feedback","The danger of repairing furniture","The importance of shorter videos","视频示范清楚，却不能发现学习者的错误。邻居的即时反馈才是重点。"],
 ["Our school replaced paper notices with messages on a phone app. Parents saw changes quickly, but some grandparents who collected children missed them. The school now also keeps a small noticeboard by the gate.","What lesson did the school learn?","Different readers need different ways to get news.","Printed notices are always faster.","Only parents should collect children.","学校保留两种渠道来照顾不同人群。also 说明没有完全取消手机消息。"],
 ["I once measured a good holiday by the number of places I visited. Last summer I spent a week in one village, buying bread at the same shop and learning local names. For the first time, leaving felt like saying goodbye to friends.","Which idea best sums up the passage?","Staying longer can deepen a travel experience.","Travel requires careful shopping.","A good trip must cover several places.","旧标准是地点多，新体验是在一处建立联系。最后一句点明这种变化。"]
 ]]
 ,['识别同义改写','配对时概括“谁、做什么、为什么”，别只抓原词。',[
 ["Mia: Our street has plenty of bins. What I need is a picture on each one showing which kind of waste goes inside.","Which statement matches Mia?","Clear labels would make sorting easier.","The street needs more bins.","Collections should be more frequent.","a picture on each one 就是给每个桶做清楚的标识。plenty 排除了增设垃圾桶。"],
 ["Luis: I can afford the lessons. What stops me is the last train. It leaves ten minutes before class ends.","Which statement matches Luis?","Transport times make attendance difficult.","Fees are beyond his budget.","Longer lessons would suit him.","last train 的时间与下课时间冲突。can afford 已排除费用问题。"],
 ["Rita: I learn most at the club when other members tell me why a photo works. Winning a prize is nice, but I could manage without the competitions.","Which statement matches Rita?","Comments from others matter most.","The club needs more prizes.","Members should work alone.","tell me why 对应 comments，most 表明首要价值。"],
 ["Owen: We get a long list of rules on our first day. I'd remember them better if someone took us around and showed us what to do in each room.","Which statement matches Owen?","A practical tour would help newcomers.","The rules should be stricter.","New workers need more written lists.","took us around 指实地参观，showed us 对应实际示范。"],
 ["Lily: On my way to work I pass a shop that sells loose rice. I take my own jar and buy just enough for the week. No bag to throw away afterwards.","Which statement matches Lily?","Reusing containers reduces waste.","Shopping online saves travel time.","Larger packets are better value.","own jar 和 no bag 共同指向重复使用容器，减少包装垃圾。"],
 ["Ben: I don't mind a queue if I know how long it will take. At the clinic, a screen tells me roughly when my turn will come. I can get a coffee without worrying.","Which statement matches Ben?","Knowing the waiting time reduces stress.","Clinics should offer free drinks.","The clinic must stop taking bookings.","roughly when 是预计时间，without worrying 对应减少焦虑。"]
 ]],
 ['区分支持与保留','读完转折和条件之后再选，检查否定、范围与语气。',[
 ["Asha: Working at home saves me a long journey. Still, I wouldn't want to do it every day. Planning a new project is easier when we're in the same room.","Which view does Asha express?","A mix of home and office work is useful.","Everyone should work from home every day.","Commuting helps people plan projects.","Still 后否定每天在家办公，同时认可节约通勤时间，支持混合办公。"],
 ["Leo: I'd welcome a new sports centre as long as children from nearby schools could use it after class. Another expensive private club would be of little use to us.","Which view does Leo express?","His support depends on access for pupils.","He opposes all new sports facilities.","He would prefer a private club.","as long as 引出支持条件。反对高价私人俱乐部不等于反对运动中心。"],
 ["Jane: Reviews help me find out if a hotel is noisy. But I never choose a place on its stars alone. What counts as a good breakfast can vary a lot.","Which view does Jane express?","Reviews are useful but have limits.","Ratings always tell the whole story.","Guests should stop writing reviews.","前句肯定评论的作用，后句指出评分有局限。never 与 alone 要连起来理解。"],
 ["Sam: The free bike scheme is a good start. Until there's a safe path across the bridge, though, my children will continue to take the bus.","Which view does Sam express?","Safety matters as well as price.","Free bikes have solved the travel problem.","Bus fares should rise.","though 后强调桥上道路安全是另一项必要条件。"],
 ["Ella: I wouldn't ban phones in class. They make excellent dictionaries. During a group discussion, however, I'd ask everyone to put them away.","Which view does Ella express?","Phone use should depend on the activity.","Phones should never enter a classroom.","Dictionaries make discussions impossible.","查词认可、讨论时收起，态度随活动而变。注意 wouldn't ban。"],
 ["Tim: I enjoy the market just as it is. If it stays open later, it may attract more visitors, but those of us living upstairs will get less sleep.","Which view does Tim express?","Longer hours may disturb local residents.","The market should be closed permanently.","More visitors will make the area quieter.","but 后是居民睡眠可能受影响。他喜欢现有市场，没有要求关闭。"]
 ]],
 ['根据词性选词','先看空格两侧的语法位置，再比较同根词的形式。',[
 ["The team needs a more ____ way to store fresh food during long journeys.","Choose the best word.","reliable","reliably","rely","a more ___ way 中空格修饰名词 way，需形容词 reliable。"],
 ["After the storm, volunteers worked ____ to clear the road before dark.","Choose the best word.","quickly","quick","quickness","修饰动词 worked 要用副词 quickly。quick 是形容词，quickness 是名词。"],
 ["The final ____ about the new bus route will be announced on Friday.","Choose the best word.","decision","decide","decisive","The final 后缺主语中心名词。decision 是名词，decisive 是形容词。"],
 ["The new signs should ____ the number of visitors who get lost.","Choose the best word.","reduce","reduction","reduced","情态动词 should 后接动词原形 reduce。"],
 ["The instructions were so ____ that even experienced users needed help.","Choose the best word.","confusing","confused","confusion","说明本身令人困惑，用 confusing。confused 通常描述人的感受。"],
 ["Regular ____ is essential if you want to speak with confidence.","Choose the best word.","practice","practical","practically","形容词 Regular 后缺名词作主语。practice 是练习，practical 是实用的。"]
 ]],
 ['搭配与逻辑','把候选词放回整句，核对介词搭配和上下文的因果、转折。',[
 ["The outdoor concert was cancelled ____ of the heavy rain, so we went home early.","Choose the best word.","because","although","despite","空后已有 of，because of 加名词短语表示原因。despite 后不接 of。"],
 ["We look forward to ____ you at the opening of our new shop.","Choose the best word.","seeing","see","saw","look forward to 中 to 是介词，后接动名词 seeing。"],
 ["The flat is small. ____, it is close to work and has a lovely view.","Choose the best word.","However","Therefore","Otherwise","由缺点转为优点，用 However。后面的优点并非面积小造成的结果。"],
 ["Please remind me to ____ the library books on my way home.","Choose the best word.","return","returning","returned","remind someone to do something 表示提醒某人去做某事。"],
 ["The town has made steady ____ in reducing air pollution over the past year.","Choose the best word.","progress","journey","permission","make progress in doing something 表示在某方面取得进展。progress 不可数。"],
 ["You can borrow my camera ____ you promise to keep it dry.","Choose the best word.","if","unless","although","承诺保持干燥是借相机的条件。unless 表示除非，会把意思反过来。"]
 ]]
];
