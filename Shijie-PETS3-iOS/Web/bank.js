// All passages and tasks are original exercises. Stable IDs preserve local progress.
const bank={}, levels=['初级','中级','高级'], names={v:'核心词汇',l:'听力理解',r:'阅读理解',w:'写作训练',s:'口语练习',p:'水平测试'};
const add=(id,level,type,props)=>bank[id]={id,level,type,...props};
const items=(level,type)=>Object.values(bank).filter(q=>(level==null||q.level===level)&&(!type||q.type===type));
const words=[
`available|adj.|有空的|Are you available for a call this afternoon?|今天下午你有空接电话吗？
appointment|n.|预约|I have a dentist's appointment on Friday.|我周五约了牙医。
borrow|v.|借入|May I borrow your pen for a minute?|我能借用一下你的笔吗？
improve|v.|改善|Reading aloud can improve your pronunciation.|大声朗读可以改善你的发音。
nearby|adj.|附近的|We found a nearby café for lunch.|我们在附近找到一家咖啡馆吃午餐。
instead|adv.|代替|The bus was full, so we walked instead.|公交车满了，我们改成步行。
enough|adj.|足够的|Do we have enough time to catch the train?|我们有足够的时间赶火车吗？
decide|v.|决定|You can decide which seat to take.|你可以决定坐哪个座位。
prepare|v.|准备|I need to prepare for tomorrow's interview.|我得为明天的面试做准备。
return|v.|归还|Please return the books by Monday.|请在周一或之前归还这些书。
journey|n.|旅程|The train journey took four hours.|这段火车旅程花了四个小时。
usually|adv.|通常|We usually eat at home on weekends.|周末我们通常在家吃饭。
invite|v.|邀请|Let's invite our new neighbors to dinner.|咱们邀请新邻居来吃晚饭吧。
quiet|adj.|安静的|I need a quiet place to study.|我需要一个安静的学习场所。
message|n.|口信|Would you like to leave a message?|您要留个口信吗？
choose|v.|选择|You may choose one of the two courses.|你可以从两门课中选一门。
arrive|v.|到达|What time will the parcel arrive?|包裹几点到？
ticket|n.|票|Keep your ticket until you leave the station.|出站前请保留车票。
healthy|adj.|健康的|Walking to work is a healthy habit.|走路上班是个健康的习惯。
price|n.|价格|The price includes breakfast.|这个价格包含早餐。
carry|v.|携带|Always carry your student card with you.|记得随身携带学生证。
early|adv.|提前|She came ten minutes early.|她提前十分钟到了。
repair|v.|修理|Can you repair this old bicycle?|你能修好这辆旧自行车吗？
meeting|n.|会议|Our weekly meeting starts at nine.|我们的周会九点开始。`,
`postpone|v.|推迟|We had to postpone the picnic until the storm passed.|我们只好推迟野餐，等暴风雨过去。
convenient|adj.|方便的|Is it convenient for you to meet at noon?|你中午方便见面吗？
reduce|v.|减少|Sharing a ride can reduce travel costs.|拼车能降低出行成本。
opportunity|n.|机会|The job gave me an opportunity to travel abroad.|这份工作给了我出国旅行的机会。
complaint|n.|投诉|She filed a complaint about the broken lift.|她就电梯故障提出了投诉。
consider|v.|考虑|You should consider taking a later flight.|你应考虑改乘晚一点的航班。
avoid|v.|避免|Leave now to avoid the morning traffic.|现在出发能避开早高峰。
experience|n.|经验|This position requires two years of work experience.|这个岗位需要两年工作经验。
remind|v.|提醒|Please remind me to bring my passport.|请提醒我带护照。
compare|v.|比较|Always compare prices before buying a laptop.|买笔记本电脑前要先比较价格。
responsible|adj.|负责的|Who is responsible for booking the room?|谁负责预订房间？
suggestion|n.|建议|Thank you for your helpful suggestion.|谢谢你提出的实用建议。
attend|v.|出席|Will you attend the opening ceremony?|你会出席开幕式吗？
local|adj.|当地的|We ordered a dish made with local vegetables.|我们点了一道用当地蔬菜做的菜。
provide|v.|提供|The hotel will provide towels for all guests.|酒店会为所有客人提供毛巾。
ordinary|adj.|普通的|It looked like an ordinary paper bag.|它看起来就是个普通纸袋。
patient|adj.|有耐心的|A good teacher is patient with beginners.|好老师对初学者有耐心。
receive|v.|收到|Did you receive my email yesterday?|你昨天收到我的邮件了吗？
purpose|n.|目的|What is the main purpose of your visit?|你此行的主要目的是什么？
suitable|adj.|合适的|These shoes are suitable for long walks.|这双鞋适合长距离步行。
apply|v.|申请|Students can apply for a travel grant.|学生可以申请旅行补助。
afford|v.|负担得起|We cannot afford to rent a larger flat.|我们租不起更大的公寓。
include|v.|包括|Does the tour fee include lunch?|旅行费用包含午饭吗？
permission|n.|许可|You need written permission to enter the lab.|进入实验室需要书面许可。`,
`evidence|n.|证据|The report offers little evidence to support its claim.|这份报告几乎没有提供能支撑其论断的证据。
reluctant|adj.|不情愿的|Despite the benefits, staff were reluctant to change their routines.|尽管有好处，员工仍不愿改变日常习惯。
alternative|n.|替代选择|The night train is a cheaper alternative to flying.|夜班火车是比乘飞机更便宜的选择。
consequence|n.|后果|One unexpected consequence of the closure was a rise in online sales.|停业意外地导致了线上销售增长。
estimate|v.|估算|It is hard to estimate the total cost without a plan.|没有方案就很难估算总成本。
distinguish|v.|区分|The twins look so alike that few can distinguish one from the other.|这对双胞胎长得很像，很少有人能分清。
efficient|adj.|高效的|An efficient heating system uses less energy for the same result.|高效的供暖系统能以更少能耗达到相同效果。
maintain|v.|维持|Small shops struggle to maintain a steady income in winter.|小店在冬天很难维持稳定收入。
reliable|adj.|可信赖的|The old clock is still a reliable guide to the time.|这座老钟报时依然可靠。
influence|v.|影响|Advertisements can influence the choices we make.|广告会影响我们的选择。
participate|v.|参加|Even shy learners can participate in a small group discussion.|即使害羞的学习者也能参与小组讨论。
temporary|adj.|临时的|The bridge is a temporary solution until the tunnel reopens.|这座桥只是隧道重新开放前的临时方案。
approach|n.|方法|The school is testing a new approach to teaching science.|学校正在试验理科教学的新方法。
despite|prep.|尽管|The team finished on time despite a shortage of materials.|尽管材料紧缺，团队仍按时完工。
benefit|v.|受益|Both groups will benefit from sharing equipment.|两组都会从共享设备中受益。
accurate|adj.|准确的|Without recent figures, the forecast may not be accurate.|缺乏近期数据，预测可能不准确。
priority|n.|优先事项|When resources are limited, safety remains our first priority.|资源有限时，安全仍是我们的首要任务。
justify|v.|证明合理|Extra features alone cannot justify such a high price.|仅凭附加功能无法证明如此高价是合理的。
gradually|adv.|逐渐地|Demand rose gradually over the next twelve months.|在接下来的一年中需求逐渐增加。
independent|adj.|独立的|An independent review was carried out by an outside team.|外部团队开展了独立评审。
obstacle|n.|障碍|Lack of transport is a major obstacle to finding work here.|交通不便是在这里找工作的一大障碍。
flexible|adj.|灵活的|Parents welcomed the company's flexible working hours.|家长们很欢迎公司灵活的工时安排。
assume|v.|想当然地认为|Do not assume that silence means agreement.|不要想当然地认为沉默就表示同意。
preserve|v.|保护并保存|The town hopes to preserve its historic buildings for future generations.|镇上希望为后代保存历史建筑。`
];
const distract=[
['cancel','repeat','announce'],['grateful','familiar','dangerous'],['invite','recognize','invent'],['invitation','appointment','agreement'],['habit','decision','mistake'],['refuse','prevent','expect'],['join','attract','increase'],['distance','patience','permission'],['remember','suggest','explain'],['invent','lend','forget'],['curious','absent','careful'],['permission','apology','mistake'],['invite','arrive','reach out'],['distant','electronic','private'],['describe','advise','repair'],['otherwise','active','annual'],['crowded','nervous','plain'],['borrow','enter','reach'],['method','attention','subject'],['grateful','interested','similar'],['replace','belong','offer'],['cost','supply','own'],['attend','join','refuse'],['attention','experience','courage'],
['advice','interest','distance'],['due','able','eager'],['addition','access','invitation'],['cause','purpose','requirement'],['decorate','deliver','replace'],['combine','collect','borrow'],['expensive','traditional','wasteful'],['declare','consume','display'],['random','daily','careless'],['install','prevent','hire'],['consist','refer','depend'],['permanent','regular','familiar'],['invitation','reply','entrance'],['because','although','unless'],['succeed','raise','achieve'],['patient','generous','loyal'],['origin','routine','location'],['refuse','promote','imagine'],['loudly','politely','previously'],['internal','instant','indoor'],['access','advantage','answer'],['valuable','narrow','anxious'],['require','remind','inform'],['remove','translate','borrow']
];
words.forEach((part,l)=>{
 const rows=part.split('\n').map(x=>x.split('|'));
 rows.forEach(([word,pos,zh,ex,cn],i)=>{
  let options=l?[word,...distract[(l-1)*24+i]]:[0,7,13,18].map(j=>rows[(i+j)%rows.length][2]);
  add('v'+l+'_'+i,l,'v',{word,pos,zh,ex,cn,title:word,prompt:l?ex.replace(new RegExp('\\b'+word+'\\b','i'),'_____'):word,options,answer:0,hint:l?cn:ex,why:word+'  '+pos+' '+zh+'\n'+ex+'\n'+cn});
 });
});
const listening=[
`集合时间|Our bus leaves at nine. Please meet outside the hotel at eight forty so we can check the tickets together.|When should the group meet?|At 8:40.|At 9:00.|At 8:20.|At 9:40.|meet 表示集合，leaves 表示出发。|eight forty 是集合时间，九点是发车时间。
借书提醒|Your books are due on Monday. If you need them longer, you can renew them online before then.|How can the listener keep the books longer?|Renew them online.|Pay in cash.|Call a friend.|Buy them on Monday.|留意 if 后的条件和做法。|renew them online 指在网上续借。Monday 是到期日。
午餐安排|I made sandwiches this morning. We can eat them in the park if the weather stays fine.|Where might they have lunch?|In a park.|In a café.|At school.|At a station.|听表示地点的介词短语。|in the park 指在公园里，前提是天气好。
车站广播|The next train to the airport will leave from platform six, not platform four. Please follow the blue signs.|Which platform should passengers go to?|Six.|Four.|Two.|Eight.|注意 not 后被否定的数字。|platform six 是新站台，four 是原来的站台。
失物招领|A black umbrella was left in Room Seven. The owner can pick it up at the front desk after class.|Where can the owner collect the umbrella?|At the front desk.|In Room Seven.|At the gate.|In the library.|pick up 表示领取。|七号教室是遗失地点，前台才是领取地点。
课后活动|I used to play football after school. Now I go swimming with my sister every Tuesday.|What does the speaker do on Tuesdays now?|Go swimming.|Play football.|Go shopping.|Study at home.|used to 指以前，now 指现在。|现在每周二去游泳，踢足球是过去的习惯。
生日礼物|Tom has plenty of books, so I bought him a blue scarf for his birthday. I hope he likes it.|What did the speaker buy for Tom?|A scarf.|A book.|A cap.|A bag.|留意 bought him 后面的名词。|a blue scarf 是一条蓝色围巾。
看病改期|This is Hill Clinic. Doctor Green is away today. Please come tomorrow morning at ten instead.|When should the listener see the doctor?|Tomorrow morning.|This afternoon.|Tonight.|Tomorrow evening.|instead 表示更改后的安排。|tomorrow morning at ten 指明天上午十点。`,
`临时换场|We planned to hold the workshop in the main hall. However, the roof is being repaired, so please go to the room above the café. The starting time remains the same.|What has changed about the workshop?|Its location.|Its starting time.|Its subject.|Its price.|区分原计划与 however 后的新安排。|屋顶维修导致地点改变，remains the same 表示开始时间未变。
票价优惠|A single museum ticket costs twelve pounds. A group of five or more pays only nine pounds per person. There are six of us, so I'll book together.|How much will the whole group pay?|54 pounds.|45 pounds.|72 pounds.|60 pounds.|先判断能否享受优惠，再乘人数。|六人满足五人及以上的要求，每人九英镑，共五十四英镑。
面试电话|Thanks for sending your application. We have your photo and work samples, but the document listing your previous jobs is missing. Could you email it by Friday?|What does the caller need?|A record of past employment.|An additional photo.|A project sample.|A new email address.|but 后指出了缺失的文件。|previous jobs 指过去的工作，与 past employment 同义。
图书馆服务|During exam week the library will stay open until midnight. Only students with a valid card may enter after nine. The café will close at its usual time of eight.|What must students do to enter at ten in the evening?|Show a valid student card.|Buy a drink.|Book a desk.|Arrive with a teacher.|把提问时间与规定时间对照。|晚上十点已经过了九点，需要有效的学生证。
出行建议|Driving may look quicker on the map, but parking near the theatre is almost impossible on Fridays. I'd take the underground and walk the last five minutes.|What does the speaker recommend?|Taking the underground.|Driving all the way.|Changing the date.|Going by bicycle.|注意 I'd take 表达的建议。|说话者指出停车难，建议乘地铁再步行。
课程反馈|The course was a little expensive, and the room was too small. Still, the chance to get personal advice on every piece of writing made it worth the money.|What did the speaker value most?|Individual feedback.|Cheap lessons.|A large classroom.|Free textbooks.|still 引出让步后的重点。|personal advice 和 individual feedback 都指针对个人的反馈。
快递留言|Your parcel was too large for the letter box. I tried your neighbor, but nobody answered, so I took it back to the post office. Please bring identification when you collect it.|Where is the parcel now?|At the post office.|Inside the letter box.|With a neighbor.|At the front door.|按尝试的先后顺序听结果。|两个投递途径都没有成功，包裹最终被带回邮局。
聚餐变更|I booked a table for eight people, but two colleagues have decided to work late. Please ask the restaurant to keep the booking for six. We are still arriving at seven.|What should the listener change?|The number of guests.|The arrival time.|The restaurant.|The menu.|区分人数和时刻。|八人减去两人后改成六人，七点到店的时间没变。`,
`试行政策|When the council offered free bus rides on Saturdays, I expected the shops to get busier. Sales barely changed, yet the streets became noticeably quieter. That alone makes me hope the scheme survives beyond the summer.|How does the speaker feel about the scheme?|It deserves to continue for an unexpected reason.|It should end because sales dropped.|It has attracted far more shoppers than expected.|It should operate only in winter.|区分最初预期、实际效果和最终态度。|销售额几乎没变，但街道变得安静。That alone 指向这一意外收益。
研究结论|Students who attended the optional reading group achieved higher marks. It is tempting to credit the meetings. Remember, though, those who signed up were already reading twice as many books as their classmates before the course began.|What is the speaker warning against?|Treating a link as proof of cause.|Making attendance optional.|Reading too many books.|Comparing exam subjects.|留意参加活动之前两组的差异。|原本的阅读习惯可能解释高分，不能仅凭相关性断言活动造成了差异。
工作取舍|I nearly turned the offer down. The salary was no higher than my current one, and the commute was longer. Then they agreed to let me work from home four days a week. Suddenly the extra distance hardly mattered.|What made the speaker reconsider?|A flexible work arrangement.|A substantial pay rise.|A shorter route to work.|A promotion at the current job.|寻找 then 后的转折。|每周四天居家办公降低了通勤距离的影响，薪水并没有增加。
社区募捐|The aim was to collect a hundred coats. We ended up with nearly twice that number. What we hadn't allowed for was the amount of space they would take up. If you know of an empty room nearby, please speak to me afterwards.|What is the speaker mainly looking for now?|Temporary storage.|More donated clothing.|Volunteers to wash coats.|Money to buy furniture.|以最后的请求判断交际目的。|衣服收到很多，问题变成存放空间不足，empty room 是关键。
展览评价|The exhibition guide promised an account of life in the factories. We learned a great deal about the machines and their inventors. As for the people who operated them, I came away knowing little more than when I arrived.|What is the main criticism?|Workers' lives received too little attention.|There were too many personal stories.|The guide gave inaccurate dates.|The machines were poorly displayed.|对比承诺与参观后的收获。|机器和发明家介绍很多，但工人的情况几乎没讲，语气表达失望。
会议纪要|I'm happy to circulate the figures today if everyone understands they are estimates. Once the final invoices arrive on Thursday, I'll replace the table. Please wait for that version before quoting any numbers to clients.|What should the team do?|Delay sharing figures with clients.|Issue the estimates to clients now.|Cancel Thursday's meeting.|Ask clients for invoices.|区分团队内部和客户两个对象。|当前估算可以内部流转，对客户引用数字要等替换后的版本。
城市绿地|The park attracted fewer visitors in January than in July. Some say this proves the new design has failed. Yet the old park showed an even sharper winter decline, and the number of regular walkers has actually risen.|What does the speaker imply?|Seasonal figures need context.|The redesign should be abandoned.|More people walked in January than in July.|Winter visitors dislike exercise.|关注两次对比使用的基准。|冬季本来就有下降，旧公园降幅更大。只比较一月与七月会遗漏季节因素。
学习方法|I spent months filling notebooks with new expressions. I could recognize most of them on paper, but hardly any came to mind in conversation. These days I pick just three a week and find excuses to slip them into phone calls.|How has the speaker changed the way of learning?|By actively using fewer expressions.|By taking more detailed notes.|By replacing calls with written messages.|By avoiding unfamiliar words entirely.|对比识别词汇与主动表达。|现在每周只选三个表达并在通话中使用，重点从大量记录转向主动运用。`];
const reading=[
`周末公告|The pool opens at 8 a.m. on weekdays. At weekends it opens two hours later. Children under twelve must come with an adult.|When does the pool open on Sunday?|10 a.m.|6 a.m.|8 a.m.|12 noon.|weekdays 是工作日，weekends 是周末。|周日比工作日晚两小时，八点加两小时是十点。
课程通知|On rainy days, our running club meets in the school gym. Please bring clean shoes. On sunny days we meet at the south gate and run around the lake.|Where do members meet when it rains?|In the gym.|At the south gate.|By the lake.|At a shop.|rainy 和 rains 都跟下雨有关。|下雨天在学校体育馆集合，南门是晴天的集合点。
短讯留言|Hi Ben, I have left your key with the woman at the front desk. My train was early, so I could not wait. Call me when you get in. Anna|Why did Anna leave the key at the desk?|She had to leave early.|She lost her phone.|Ben was at the station.|The desk was closed.|so 连接原因和结果。|火车时间早，Anna 不能等 Ben，只得把钥匙留下。
购物须知|Our shop accepts returns within fourteen days. Please bring the receipt. Books with writing inside cannot be returned, even with a receipt.|Which item can be returned?|A clean book bought yesterday with a receipt.|A book full of notes bought today.|A book bought a month ago.|A clean book without a receipt.|找出时间、凭证和书本状态三个条件。|昨天购买、有小票且没有写过字，三个条件都满足。
社区活动|Each Saturday, Lucy takes her dog to visit older people who live alone. She says the best part is seeing them smile when they hear the dog at the door.|What does Lucy like most?|Seeing the older people smile.|Buying food for her dog.|Being alone at home.|Walking long distances.|the best part 指最喜欢的部分。|她最喜欢看到独居老人因为狗狗到来而露出笑容。
图书交换|Bring two of your old books to our reading day and take home one book from another reader. The rest will go to a village school.|Who will get the remaining books?|A village school.|A bookshop.|The first reader.|A city museum.|the rest 和 remaining 含义相近。|剩余的书会送给一所乡村学校。
通勤习惯|Jack lives near his office. He takes a bus only when it rains. Most mornings he walks because he enjoys the fresh air.|How does Jack usually go to work?|On foot.|By bus.|By car.|By train.|most mornings 表示多数早晨。|walks 和 on foot 都表示步行，雨天才乘车。
餐厅海报|Lunch costs ten pounds and comes with tea. For two pounds more, you can have a piece of cake. Water is free all day.|What is included in the lunch price?|Tea.|Cake.|Coffee.|Juice.|comes with 表示随餐提供。|午餐价格包含茶，蛋糕需另付两英镑。`,
`共享书架|A neighborhood shop put a small shelf outside its door. Customers were invited to leave a book and take another. At first the owner worried that people would simply empty the shelf. Within a month, however, she had to add a second one.|What probably happened during the first month?|More books arrived than were taken.|The owner stopped accepting books.|Nobody noticed the shelf.|The books became too expensive.|通过 added a second shelf 推断发生的变化。|原本担心书会被拿光，结果需要增加书架，说明留下的书多于取走的书。
弹性上班|After a trial period, staff were allowed to choose when to start work between seven and ten. Most reported less stress on their journey. Managers, however, found it harder to organize morning meetings and introduced a common hour from ten to eleven.|Why was a common hour introduced?|To make meetings easier to arrange.|To give staff longer journeys.|To shorten lunch breaks.|To cancel flexible working.|在措施前找管理者面临的问题。|统一时段保证大家能同时参会，其他时间仍保持弹性。
植物观察|Mina put two identical plants on her desk. She moved one closer to the window and gave both the same amount of water. After six weeks the plant by the window had more leaves. She decided to repeat the experiment with ten pairs of plants.|What factor did Mina deliberately change?|The amount of light.|The type of plant.|The amount of water.|The length of the experiment.|留意相同条件和被改变的条件。|只改变了植物离窗户的距离，从而改变了光照。
志愿服务|New volunteers at the animal center used to spend their first day reading a thick handbook. Now they follow an experienced helper for a morning and consult the handbook only when needed. Fewer volunteers leave after the first week.|What is the main change in training?|Learning by watching real work.|Removing all written guidance.|Shortening the working week.|Employing fewer helpers.|used to 与 now 构成过去和现在的对比。|现行做法是跟随有经验的人观察学习，仍可按需查阅手册。
课程选段|Evening classes attract many people who work full time. _____ This is why several colleges now offer recorded lessons that learners can watch at a time that suits them.|Which sentence best fills the gap?|However, unexpected overtime can keep them away.|Students enjoy meeting in person every week.|Some classes are held in large rooms.|Tutors often ask questions during lessons.|This 指向上一句所述的问题。|临时加班使人缺课，正好解释提供可随时观看的录播课的原因。
自行车道|When a cycle lane replaced a row of parking spaces, shop owners feared losing customers. A survey later found that cyclists spent less per visit than drivers but came three times as often. Monthly sales on the street rose slightly.|Which detail helps explain the rise in sales?|Cyclists visited more often.|More parking spaces became available.|Drivers spent more than before.|The shops cut their prices.|区别单次消费与消费频率。|骑车顾客虽然单次花费较少，但到访更频繁，这有助于解释月销售额上升。
预约规则|Visitors can reserve a study desk up to seven days in advance. A reservation is held for fifteen minutes after the start time. After that, anyone waiting may use the desk. Leaving a bag on a desk does not count as checking in.|What may happen if a visitor arrives twenty minutes late?|Someone else may already be using the desk.|The booking will last seven more days.|A bag will guarantee the desk.|The visitor must pay a fine.|held 指位置保留的时间。|迟到二十分钟超过十五分钟保留期，其他人可能已经入座。
远程协作|When our team moved online, we tried to copy every office meeting on screen. By Friday we were exhausted. We now share routine updates in writing and reserve video calls for decisions that require discussion.|What principle guides the team's choice now?|Match the communication method to the task.|Make every meeting longer.|Avoid making decisions online.|Replace all writing with calls.|找出 routine updates 和 decisions 的不同处理方法。|常规动态用文字，需要讨论的决定才开视频会，沟通方式随任务而变。`,
`数字阅读|A school proudly announced that downloads from its digital library had doubled. A closer look showed that most of the increase followed a change in the app. Previously, readers could sample the first chapter online. Now they had to download the entire book to see a single page. A survey found little change in how many books students actually finished.|Which claim is best supported by the passage?|A change in measurement can create an impression of progress.|Students have stopped reading printed books.|Removing previews made students finish more books.|Downloads are always a reliable measure of reading.|区分下载行为和真正的阅读结果。|预览方式改变就会增加下载量，读完的书却没有明显变多，说明指标变化可能制造进步的假象。
公众参与|The city moved a public consultation from a Tuesday morning to a Saturday afternoon. Attendance doubled. However, when officials mapped the addresses of those present, almost everyone still came from the same two neighborhoods. The next meeting will be held near a bus station on the opposite side of town.|What distinction are officials making?|A larger audience is not necessarily a more representative one.|Weekend meetings are always more expensive.|Only regular visitors should influence policy.|The previous meeting had too many speakers.|同时看人数和地理分布。|人数变多不等于参与群体更广，换地点是为了接触其他片区的居民。
维修经济|A repair shop charges for an inspection but takes that fee off the final bill if the customer goes ahead. Some customers still pay for the inspection and leave with a broken appliance. To the owner, this is not a failure. Knowing that a machine is beyond economical repair can save someone the cost of several unsuccessful attempts.|Why does the owner defend the inspection fee?|The diagnosis itself can help customers avoid waste.|It guarantees every appliance can be fixed.|It discourages customers from asking questions.|It covers the full cost of replacement.|找出顾客在没有修好机器时仍得到的价值。|检查能判断是否值得修，避免反复尝试花冤枉钱，因此诊断本身有价值。
因果衔接|An empty bench is often taken as evidence that nobody needs it. _____ A short rest, however, may be precisely what allows an older resident to complete a journey to the shops. Counting only how many people are seated at a particular instant can therefore undervalue the bench.|Which sentence best connects these ideas?|Many people who use a bench stay for less than a minute.|Wooden benches are relatively cheap to replace.|Older residents often prefer shopping online.|The town plans to remove a nearby crossing.|下句的 a short rest 和末句的 particular instant 是线索。|停留太短可能导致某一时刻无人就坐，恰好解释低使用率表象与实际价值之间的差别。
设计取舍|A navigation app once suggested the fastest route through narrow residential streets. After complaints, the designers added an option that directs drivers along larger roads. It may add two minutes to a trip, but early users report fewer difficult turns. The option is labeled “simpler” rather than “slower.”|What idea is reflected in the new label?|Travel quality involves more than time.|All drivers want to minimize distance.|Residential roads have become wider.|The new route is faster in every case.|思考新标签强调的是哪一类体验。|虽然耗时多两分钟，转弯却更容易。“更简单”强调了速度以外的体验。
博物馆藏品|When the museum invited residents to lend everyday objects for a local history exhibition, staff expected to spend most of their time photographing the items. Instead, it was the task of recording owners' memories that filled their days. Without these accounts, a dented lunch box was simply a dented lunch box.|What does the final sentence suggest?|Personal accounts give ordinary objects historical meaning.|Damaged objects should be excluded from museums.|Photographs make written accounts unnecessary.|The museum needed more valuable donations.|留意 these accounts 指代的内容。|物件本身很普通，主人的回忆赋予它地方历史的意义。
生产效率|One firm rewarded staff for answering customer emails quickly. Average response time fell by half, but the number of messages rose sharply. A review showed that customers were writing back because the first reply often failed to solve the problem. The firm now tracks how many issues are settled in a single exchange.|Why was the original measure replaced?|It rewarded speed without checking whether problems were solved.|It encouraged employees to write very long replies.|It caused the average response time to rise.|It ignored how often employees arrived late.|关注第一封回信之后发生的事。|只追求回复速度会忽略问题是否解决，后续来信激增暴露了这一局限。
市场试验|At a local market, a farmer put the most unusual vegetables at the front of her stall. Few customers bought them, yet many stopped to ask about them and went on to buy familiar produce. When another seller suggested giving the space to her best-selling potatoes, she smiled and left the display as it was.|Why did the farmer probably keep the display?|It attracted attention that helped sell other produce.|The vegetables at the front sold out first.|She had run out of potatoes.|Customers were unable to recognize familiar food.|将展示商品的直接销量与整摊收益分开。|稀奇的蔬菜吸引停留和交谈，间接促成常见蔬菜的购买。`];
for(const [type,parts] of [['r',reading],['l',listening]])parts.forEach((part,l)=>part.split('\n').forEach((line,i)=>{
 let [title,passage,prompt,a,b,c,d,hint,why]=line.split('|');
 add(type+l+'_'+i,l,type,{title,passage,prompt,options:[a,b,c,d],answer:0,hint,why});
}));
