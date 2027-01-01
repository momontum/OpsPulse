// Original 100-minute written practice. Item and option order is stable across restarts.
'use strict';
const exams=[];
function paper(title,seed) {
 const sheet={title,groups:[],questions:[],seed};exams.push(sheet);return sheet;
}
function addBlock(test,part,title,text,lines,pool) {
 const start=test.questions.length,group={part,title,text,start,pool};
 test.groups.push(group);
 for(const row of lines.trim().split('\n')){
  const cols=row.split('|'),prompt=cols.shift(),why=cols.pop();
  const answer=cols[0];
  let options=pool||cols.slice();
  if(!pool&&part!=='听力 B'){
    let k=(test.seed+test.questions.length*17)>>>0;
    for(let j=options.length-1;j>0;j--){ k=(Math.imul(k,1664525)+1013904223)>>>0;const n=(k>>>13)%(j+1);[options[n],options[j]]=[options[j],options[n]]}
  }
  if(part==='听力 B')options=null;
  test.questions.push({prompt,answer,why,options,group:test.groups.length-1});
 }
 group.count=test.questions.length-start;
}
const listen=(t,a,b,c)=>addBlock(t,'听力 A',a,b,c);
const read=(t,a,b,c)=>addBlock(t,'阅读 A',a,b,c);
const fill=(t,text,lines)=>addBlock(t,'听力 B','听录音补全笔记',text,lines);
const match=(t,text,pool,lines)=>addBlock(t,'阅读 B','观点匹配',text,lines,pool.split('|'));
const cloze=(t,text,pool,lines)=>addBlock(t,'阅读 C','选词填空',text,lines,pool.split('|'));
const A=paper('城市生活与学习',951);
listen(A,'A different kind of library',`When we opened the library of things, we thought the most popular items would be electric drills. Local people had told us they needed a drill for just a few minutes a year. What a surprise we had! By May there was a three-week waiting list for our sewing machines. A local theatre company had started making its own costumes, and some families wanted to repair school uniforms.
At first every member could borrow an item for seven days. The trouble was that people often needed two weekends to finish a job. We've now extended the loan period to ten days. We still charge nothing to join. If you return an item late, we ask you to give an hour of your time to the library. Next month a retired engineer will run a class on checking used tools. He's already helped us repair a dozen donations that would otherwise have been thrown away.`,
`What did the organizers expect people to borrow most?|Electric drills|Sewing machines|School uniforms|Garden chairs|开头区分了预期需求和实际需求。
Who contributed to the unexpected demand?|A local theatre group|A bicycle club|An engineering firm|A clothing shop|剧团制作演出服，需要借用缝纫机。
How long can an item now be kept?|Ten days|Seven days|Three weeks|One month|原来是七天，后来改成十天。
What happens when an item is overdue?|The member is asked to volunteer.|The member pays a joining fee.|An engineer collects it.|The loan is extended automatically.|逾期者会被请来帮忙一小时。`);
listen(A,'The change of venue',`Hello, this is Rosa from the college careers team. I'm calling about your talk next Thursday. I know we agreed to use a classroom for thirty students, but more than eighty have now signed up. We've moved the event to the theatre opposite the science building. There is no need to bring your own computer. Just email the slides to me by Tuesday afternoon so that we can test the video clips.
The talk is still at two. Could you come half an hour earlier to meet our student hosts? They have collected questions in advance, mostly about finding a first job with very little experience. They would like to spend the last twenty minutes discussing those questions instead of watching a second film. The theatre has only one visitor parking space, and it is already booked. The bus from the station stops right outside. Please let me know if you would like someone to meet you.`,
`Why was the talk moved?|More students registered than expected.|The original room was damaged.|A film crew needed the classroom.|The speaker asked for a theatre.|报名超过八十人，原教室只能容纳三十人。
What should the speaker send in advance?|Presentation slides|A list of guests|A parking form|A job application|周二下午前发幻灯片，方便测试视频。
When should the speaker arrive?|1:30 p.m.|2:00 p.m.|2:30 p.m.|1:40 p.m.|两点开始，提前半小时见学生。
What do the hosts want to do at the end?|Discuss career questions|Show another film|Introduce the science building|Collect parking tickets|学生希望用最后二十分钟讨论求职问题。`);
listen(A,'A street survey',`When the council asked us to count people using the new public square, we began with a simple rule. Anyone who crossed the painted line was counted. On the first Saturday we recorded over four thousand visits. Then one of the students noticed something odd. A man selling flowers was carrying small buckets of water from a tap on the other side of the line. Each trip added two visits to our total.
We realized we were measuring movement, not the number of different people. For the next survey we kept the original count but also interviewed one person in every twenty about the purpose of the visit. The results changed our advice to the council. Instead of recommending more shops, we suggested adding seats under the trees. Many of the people we spoke to were waiting for friends or taking a break between buses. A seat, they said, would make the square much more useful.`,
`What was counted in the first survey?|Crossings of a line|Individual shoppers|Bus journeys|Flower sales|统计的是越线次数，无法区分同一个人。
Why is the flower seller mentioned?|To illustrate repeated counting|To describe a successful business|To explain a water shortage|To introduce a new shop|他往返取水，多次被记成访问。
What was added to the second survey?|Interviews with a sample of visitors|A second painted line|A free bus service|A count of parked cars|每二十个人中访谈一位。
What did the team eventually recommend?|More seating in the shade|More shops by the bus stop|A larger flower market|Fewer trees around the square|候车和等人的需求使团队建议在树下增设座位。`);
listen(A,'Learning in the kitchen',`I joined an evening cookery class to save money. I was buying a meal on my way home from work almost every day. I expected to follow a recipe each week and take the result home. Our teacher, Helen, had a different plan. In the first lesson she put a basket of vegetables on each table and asked us to make two meals without buying anything else.
I worked with a nurse called David. Neither of us knew what to do with the large pumpkin. Helen refused to give us a recipe. Instead, she asked how much time we would have the following evening. David was working all night, and I had only fifteen minutes. So we made a thick soup and saved half the cooked pumpkin for a quick pasta sauce. I still use that idea on Sundays. The best thing I learned was to think about tomorrow's meal while preparing today's.`,
`Why did the speaker take the class?|To spend less on food|To train as a chef|To meet a nurse|To grow vegetables|经常买现成饭菜，所以希望省钱。
What did Helen ask the students to do first?|Make two meals from one basket|Copy a written recipe|Buy a list of ingredients|Bring a finished meal|第一课只用一篮蔬菜做两餐。
What question helped the pair decide?|How much time would they have the next evening?|How much did the pumpkin cost?|Who would clean the table?|Which meal was more popular?|老师引导他们根据第二天的时间安排做决定。
What was the main lesson for the speaker?|Plan more than one meal at a time.|Avoid cooking on Sundays.|Always work with a partner.|Use a recipe for every meal.|结尾强调今天做饭时考虑明天。`);
listen(A,'A return to school',`At forty I went back to college to study design. For the first few weeks I thought the other students were far ahead of me. They could produce beautiful drawings on their phones in minutes. I nearly left after our first project. My design for a bus shelter was very plain. It did, however, have a low window through which a seated passenger could see an approaching bus.
During the class discussion a student asked how I had thought of the window. I told her that my father often had to stand up to check for his bus, which was painful for him. After that, several classmates asked if they could join me on a visit to the station. We spent an afternoon watching passengers and changed almost every part of our designs. I still take longer than my classmates to draw, but I no longer think speed is the best measure of a designer.`,
`What initially worried the speaker?|Others could draw much faster.|The course was too expensive.|The bus route had changed.|The tutor was unfriendly.|同学很快就能在手机上画图，让说话人失去信心。
What was special about the speaker's design?|It gave seated people a view of arriving buses.|It had a roof made of glass.|It included a ticket machine.|It displayed departure times.|低窗让坐着的乘客也能看到来车。
Who inspired this feature?|The speaker's father|The design tutor|A bus driver|A classmate|父亲站起来看公交车很吃力，启发了这个设计。
What did the group gain from visiting the station?|A better understanding of users' needs|A quicker way to draw|A new transport timetable|An offer of paid work|观察乘客后他们修改了许多细节。`);
fill(A,`Good morning, I'm calling to ask about the weekend photography walk. Is it still on Sunday?
Yes, we've moved it from Saturday to Sunday because of the rain. Meet us outside the museum, rather than by the bridge as advertised.
What time will we finish?
At noon. We start at nine, so the whole event lasts three hours.
I've got a camera. Should I bring anything else?
We'll supply the maps. Please bring a pencil for making notes on the back of your photographs.
How much is it?
The regular price is eighteen pounds. Students pay twelve pounds. Just show your card when you arrive.
One last thing. What will we photograph?
We'll spend most of our time looking at reflections in shop windows. Later we'll go to the market to practise taking pictures of people.`,
`New day of the walk: _____|Sunday|周六改到周日，注意 moved from 和 to。
Meet outside the _____.|museum|集合地点改成博物馆外。
Length of the walk in hours: _____|3/three|九点至中午共三小时。
Item to bring for writing: a _____.|pencil|主办方提供地图，参加者带铅笔。
Student ticket in pounds: _____|12/twelve|原价十八，学生价十二。`);
read(A,'Why a bus route survived',`For years the number 14 bus ran between a small town and a group of villages in the hills. When the transport company published its annual figures, the route seemed an obvious candidate for closure. The average number of passengers per journey was six, and on some afternoons the bus ran completely empty. The company proposed using a smaller vehicle on two days a week.
At a public meeting, residents were invited to describe their most recent journey. To the surprise of the managers, several people who spoke had not used the bus for months. A shop assistant explained that she usually travelled to work with a neighbor. If that neighbor was ill, however, the early bus was the only way she could arrive before the shop opened. Without a dependable alternative, she would have to give up the job or buy a car.
A local researcher proposed a different question for the next survey. Instead of asking how often people travelled, she asked what arrangements they would have to change if the service disappeared. Almost a third of the households expected to spend more money on transport. The school predicted that several pupils would be unable to attend after-school activities.
The company still had to cut costs. It kept the early and late journeys on weekdays, replaced the least popular afternoon trips with a service that could be booked by phone, and arranged for the bus to carry parcels to village shops. The parcels brought in a small but steady income. A year later the number of regular passengers had hardly changed, but the cost of running the route had fallen enough to keep it open.`,
`Why did the company originally consider closing the route?|The buses carried too few passengers on average.|Drivers refused to work in the hills.|A new railway had opened.|The roads were unsafe.|首段用平均每趟六人说明客流偏少。
Why did the shop assistant value the early bus?|It provided a reliable backup.|It was faster than a car.|She used it every morning.|She owned the bus company.|邻居不能载她时，早班车能保障她按时到岗。
What did the researcher want to measure?|How losing the service would affect people's lives|How many people attended the meeting|Which drivers were most popular|The age of the buses|调查重点从出行频率转向停运带来的变化。
What generated new income?|Delivering parcels|Increasing fares|Selling the larger buses|Charging pupils for activities|末段指出运送包裹带来了稳定的小额收入。
What is the main lesson of the passage?|Usage figures alone may understate a service's value.|All public services should be free.|Rural residents prefer travelling by car.|A phone booking system always increases demand.|全文显示不常乘车的人也可能依赖这个备用选择。`);
read(A,'The quiet hour',`The first quiet hour at our supermarket was held almost by accident. A fault in the sound system meant that neither music nor announcements could be heard. The manager expected complaints. Instead, two people asked whether they could be told when the system would next be switched off.
One of them, a teacher called Amy, described how difficult it was for her son to shop in a noisy environment. The combination of announcements, bright screens and unexpected sounds made it hard for him to concentrate on the simplest decision. She normally gave him a list of three things to find. On the quiet morning he had managed the whole list without her help.
The store decided to try a regular quiet hour on Wednesday mornings. It reduced the brightness of advertising screens and asked staff to avoid moving large metal containers across the floor. Emergency announcements, of course, would still be made. To keep the trial affordable, no changes were made to the lighting above the food shelves.
The results were encouraging but raised a new problem. Most of the people who contacted the store were at work or school on Wednesday mornings. The store therefore added an hour on Sunday afternoons. Staff also designed a small map showing where customers could find a seat away from the busiest areas at any time.
Other branches have asked for a list of instructions. The manager is happy to share the practical details but advises them to speak to their own customers first. For one person, knowing exactly what to expect may matter more than the level of noise itself.`,
`What led to the first quiet hour?|A technical problem|A staff meeting|A children's event|A planned national campaign|音响故障意外创造了安静的购物时间。
How did Amy know the change helped her son?|He completed his shopping task on his own.|He asked to hear music.|He wrote a longer list.|He stayed at home alone.|孩子第一次不靠帮助完成整张清单。
Which feature remained unchanged during the trial?|Lighting above food shelves|Advertising screen brightness|Background music|The movement of metal containers|为控制成本，货架上方的照明未变。
Why was Sunday afternoon added?|The original time excluded many interested people.|The store closed on Wednesdays.|Customers preferred louder music.|Only staff wanted a second trial.|许多有需求的人周三上午要上学或上班。
What does the manager recommend to other stores?|Find out what local customers need.|Follow a single list of rules.|Remove all announcements forever.|Make the whole store dark.|经理建议先听取本店顾客的意见。`);
read(A,'Writing to a stranger',`On the first day of a science writing course, students were asked to explain how a refrigerator works. They produced accurate descriptions filled with technical terms. The lecturer, Professor Evans, returned the work without a grade. Attached to each paper was a question from a reader who had never studied science. One asked why a refrigerator made the kitchen warmer if its door was left open.
The questions came from a group of adults learning English at a nearby college. At first the science students thought their new readers would simply need shorter words. They replaced several technical expressions and cut long sentences in half. Yet many of the same questions came back a second time.
During a joint lesson the reason became clearer. The writers had assumed that readers understood what heat was and how it could move from one place to another. No amount of editing at sentence level could make up for that missing explanation. One pair of students began again with an example of carrying water out of a room in a bucket. They then explained which parts of the example were unlike the movement of heat.
At the end of the term, both groups were asked what they had learned. The English learners mentioned the confidence they had gained from asking questions that changed another person's work. The science students were less interested in vocabulary than in finding out what their readers already knew.
Evans now uses a similar exchange in every course. She still marks the final papers for accuracy. But before she reads them, she asks the writers to include a short note describing one change they made because of a reader's question.`,
`What did Evans initially return with each paper?|A reader's question|A final grade|A technical dictionary|An example essay|作品附上了非专业读者的问题。
Why did simpler words fail to solve the problem?|Readers lacked some basic concepts.|The descriptions became too long.|The science was inaccurate.|The readers had no questions.|缺的是关于热与传递的基础解释。
What was the purpose of the bucket example?|To connect an unfamiliar idea with a familiar action|To demonstrate a repair method|To replace the course textbook|To teach a new word for water|搬水的例子帮助读者理解抽象过程。
What did the English learners gain?|Confidence in the value of their questions|Professional science qualifications|Higher marks in science|Experience repairing equipment|他们看到自己的问题能改变别人的作品。
What must writers now submit with a final paper?|An account of a reader-inspired revision|All their original drafts|A list of shorter words|A photograph of a refrigerator|最后一段要求简述根据读者问题所作的一处修改。`);
match(A,`A. Lin — I used to copy every new word into a notebook. Now I write down the whole sentence that caught my attention. When I look back at it, I can see which other words usually appear beside the new one.
B. Max — My sister and I choose the same short article on Friday. On Sunday we each give our opinion, but there is a catch. We must argue for the view we disagree with. It makes us read both sides carefully.
C. Eva — I record a description of my journey to work. A week later I play it on the way home and make a second recording. The difference tells me more than a score would.
D. Joe — When I put an English novel on my desk, it stays there for months. When I put it in my bag and read two pages at the bus stop, I finish a book every few weeks.
E. Mei — My favorite exercise is to explain a news story to my grandfather without showing him the article. If I cannot make a point clear, I know exactly which part to read again.`,
'Read in short spare moments|Check understanding by teaching|Keep words in context|Use a dictionary for every word|Compare recordings over time|Defend the opposite opinion|Read only books for children',
`Lin|Keep words in context|整句记录保留单词的搭配环境。
Max|Defend the opposite opinion|必须为自己不同意的观点辩护。
Eva|Compare recordings over time|通过前后两次录音观察进步。
Joe|Read in short spare moments|利用等车的零碎时间阅读。
Mei|Check understanding by teaching|通过向家人解释发现理解漏洞。`);
cloze(A,`When a small park opened in the center of town, the designers left one decision to its visitors. They did not build permanent paths immediately. Instead, they waited to see how people would [46] across the grass. Within a few weeks a network of narrow tracks became [47]. Some of these tracks followed the routes that the designers had expected, but others came as a [48].
The busiest route linked the bus stop directly to a side entrance of the hospital. On the original plan, people would have had to make a long [49] around a flower bed. The planners decided to [50] the bed with a narrower one and turn the track into a smooth path. This made the journey [51] for people pushing wheelchairs.
The experiment was not without its problems. During heavy rain, the ground became too [52] to use. The park also needed a temporary route for visitors who could not walk on grass. Even so, observing visitors gave the team [53] that a drawing alone could not provide. The approach is now being [54] in two other parks. In each case, local residents will be invited to comment before the final paths are [55].`,
'visible|tested|replace|enter|surprise|built|easier|soft|evidence|detour|travel|similar|instead|paid|patient',
`[46]|travel|travel across 表示穿过某片区域。
[47]|visible|小径逐渐变得可见，became 后接形容词。
[48]|surprise|come as a surprise 表示出乎意料。
[49]|detour|make a detour 表示绕行。
[50]|replace|replace A with B 表示用 B 替换 A。
[51]|easier|改造后推轮椅通行更方便。
[52]|soft|雨后地面过于松软。
[53]|evidence|观察提供了图纸无法提供的证据。
[54]|tested|方法正在另外两个公园试行。
[55]|built|最终的小路被修建，使用被动语态。`);
A.essay={title:'How residents travel to work',target:120,chart:[['Bus',30,45],['Car',50,30],['Bicycle',20,25]],years:['2021','2025'],unit:'%',prompt:'The chart shows how residents of Brookfield travelled to work in two surveys. Write about 120 words. Describe the main changes, suggest a possible reason and give your view on what the town should do next.',model:`The chart compares the ways Brookfield residents travelled to work in 2021 and 2025. Cars were the most popular choice in 2021, when half of the respondents drove to work. Four years later, that figure had fallen to 30 percent. Over the same period, the share of bus users rose from 30 to 45 percent. Cycling also became slightly more popular.\nOne possible explanation is that buses now run more frequently during rush hour. The chart alone cannot prove this, so the town should ask commuters why they changed their habits. In my view, improving connections between buses and bicycle routes would help people who live far from a stop. Safe bicycle parking could be a good first step.`};
const B=paper('科技、工作与自然',3509);
listen(B,'A new approach to meetings',`Our design team used to meet every morning at half past nine. One Monday the fire alarm went off just as the meeting began. We went outside and, while we were waiting, I asked everyone to tell me one thing they needed help with that day. Within six minutes we had dealt with the only two matters that required the whole team.
The following week we tried the same question indoors. We also asked people to write a brief account of the previous day's work before arriving. Anyone could read it, but nobody had to repeat it aloud. This change helped our colleagues in other countries, who could now read the notes while we were asleep. We still keep an hour free on Thursday afternoons for discussing difficult problems. We don't always use it. Last month we needed only two of the four Thursday sessions.`,
`What interrupted the original meeting?|A fire alarm|A telephone call|A visitor|A power cut|开会时火警警报响起。
What did people discuss outside?|The help they needed|The cost of a new office|Their plans for a holiday|The cause of the alarm|每人只提出当天需要的帮助。
Who particularly benefited from the written accounts?|Colleagues abroad|New customers|Building managers|Job applicants|国外同事可以跨时区阅读纪要。
What is true of the Thursday sessions?|They are held only when needed.|They are always outdoors.|They start at half past nine.|They have been cancelled permanently.|周四留出时段，有需要才开会。`);
listen(B,'A guided walk',`You're listening to the weekend guide. Our first suggestion is a night walk at Green Lake. There is no charge for children under fourteen, but each child must be with an adult. Please note that the online booking form will close on Friday at noon, even if places remain.
The walk begins at sunset. You might be tempted to carry a bright light, but this can make it harder to see some of the animals we hope to find. The guide will lend you a small red light. Wear shoes that you don't mind getting wet, as the path passes through shallow water near the old mill. If the wind becomes too strong for the lake route, the group will visit the nearby woods. Only a warning of thunder will cause the entire event to be called off. Check your email before leaving home for the latest news.`,
`What is required of a child aged twelve?|An accompanying adult|An individual ticket at full price|A personal red light|A signed school report|十四岁以下免费，但必须有成人陪同。
When does booking close?|At noon on Friday|At sunset on Friday|On Sunday morning|When the walk begins|周五中午关闭，即使仍有空位。
Why should walkers avoid bright lights?|They may make animals harder to observe.|They may damage the path.|They cost too much to rent.|They are too heavy for children.|强光不利于观察某些动物。
What will happen in strong winds without thunder?|The group will walk in the woods.|The walk will be cancelled.|Visitors will stay at the mill.|The event will move to the morning.|大风时走林地路线，雷暴预警才取消。`);
listen(B,'A bicycle business',`My cousin and I started a bicycle repair business in a rented garage. We could do most repairs in a day, yet customers were leaving their bikes with us for a week or more. They worked the same hours we did, so collecting a bicycle often meant taking time off.
We first tried opening on Saturday mornings. The queue stretched down the street, and we spent so long serving customers that we had little time left for repairs. Then my cousin suggested using the empty space behind the garage. We installed secure lockers large enough to hold a bicycle. When a repair is complete, we send the customer a code that works until the bike is collected. At present we have six lockers, all made by a local company. Rather than adding more, our next step is to offer a similar service at the railway station, where many customers leave their bicycles during the day.`,
`Why did repaired bikes remain at the garage?|Collection hours were inconvenient.|Parts were unavailable.|The owners forgot to pay.|Most repairs took a week.|车主上班时间与车行营业时间重合。
What was the problem on Saturdays?|Serving customers left little time for repairs.|Nobody came to the garage.|The rent increased.|The garage was difficult to find.|顾客排队占用了修车时间。
How can a customer collect a bike now?|By using a code|By showing a train ticket|By asking a neighbor for a key|By calling the manufacturer|取车人会收到储物柜密码。
What is the next plan?|Introduce collection at the station|Close the garage|Double the number of garage lockers|Sell new bicycles online|下一步是在火车站提供类似服务。`);
listen(B,'A science project',`For our school science project, we wanted to find out whether the color of a roof could affect the temperature inside a building. We built four model houses from the same material. The first time we ran the experiment, the house with the black roof was actually the coolest. That puzzled us until we looked out of the classroom window at lunchtime. A large tree was shading just that house.
We moved the models to the middle of the playground and changed their positions every morning for a week. This time, the houses with lighter roofs were generally cooler in the afternoon. The difference was greatest on days without clouds. It would be easy to conclude that every house should have a white roof. Our teacher reminded us that we had collected all our figures in July. In a cold winter, extra heat inside a house might be just what the people living there wanted.`,
`What was the variable of interest?|Roof color|House size|Window shape|Wall material|研究对象是屋顶颜色对室温的影响。
Why was the first result surprising?|A tree had shaded one house.|The models had melted.|A window had broken.|All the houses were equally warm.|树荫使黑色屋顶的模型反而最凉。
When was the temperature difference largest?|On clear days|On winter nights|On rainy days|In the early morning|without clouds 即晴天。
What limitation did the teacher point out?|The study covered only one season.|The class had no thermometer.|The results were never recorded.|The houses were different sizes.|只在七月收集数据，无法代表冬季。`);
listen(B,'The museum assistant',`My first job at the museum was to write descriptions of objects for an audio guide. I made each description as complete as possible. On a test visit, an eight-year-old boy removed his headphones halfway through the first room. I asked whether the language was too difficult. He said the words were fine, but there was never a moment when he could tell his mother what he had noticed.
We shortened the recordings and ended some of them with questions. In front of an old school desk, for instance, we asked visitors to find something that was no longer allowed in a classroom. We expected them to mention the bottle of ink. Many pointed instead to the names cut into the wood. The new guide takes less time to play, but families now spend longer in the rooms. We are developing another guide with the help of teenagers, who will choose the objects themselves.`,
`What was the speaker originally asked to do?|Prepare descriptions for a guide|Repair old desks|Teach children to write|Sell museum tickets|第一份工作是为语音导览写说明。
Why did the boy remove his headphones?|He wanted time to talk to his mother.|He could not understand the language.|He disliked the first room.|The headphones were broken.|男孩觉得没机会与母亲分享发现。
What did many visitors notice on the desk?|Names cut into the wood|A missing leg|A modern pen|A broken bottle|参观者注意到了刻在木头上的名字。
What was the effect of shorter recordings?|Families stayed longer.|Fewer families came.|Teenagers stopped visiting.|Visitors avoided the desk.|录音缩短，家庭停留时间反而更长。`);
fill(B,`Can I ask about the summer course in bicycle maintenance?
Of course. We have moved the start date from the fifth to the eighth of July. It runs for four weeks.
How often do we meet?
Every Wednesday evening. The first lesson is in the college workshop. After that we work outdoors if possible.
Do I have to bring any tools?
No, but you must bring gloves. The ones we used to supply were often the wrong size.
What is the maximum number of students?
We used to accept twenty. This year we have space for sixteen, so everyone can get individual attention.
Can I book by phone?
Please use our website. You will receive an email when your place is confirmed.`,
`Starting date: July _____.|8/eighth/8th/eight|从五号改到八号。
Course length in weeks: _____.|4/four|课程为期四周。
Class day: _____ evening.|Wednesday|每周三晚上上课。
Students must bring _____.|gloves|工具由学校提供，手套自带。
Maximum number of students this year: _____.|16/sixteen|去年可收二十人，今年只有十六人。`);
read(B,'A forest of sound',`When biologist Sam Lee began counting birds in the forest near his home, he visited the same five places at sunrise once a month. Each visit took two hours. After three years he had a reliable picture of the birds that sang early in the morning. He knew almost nothing, however, about what happened after he went to work.
A university team offered to lend Lee ten small recording devices. The devices could record for five minutes every hour, day and night. A computer program would then identify the most common bird calls. Lee was delighted until he saw the first report. It claimed that a rare coastal bird appeared in the forest almost every afternoon. The sea was more than a hundred kilometers away.
Lee listened to a sample of the recordings. The unusual call came at exactly the same time each weekday. It turned out to be the brakes of a bus stopping outside a school. The computer had never encountered this particular sound in the examples it had learned from.
Rather than abandon the program, Lee asked local birdwatchers to check any surprising records and a small random sample of ordinary ones. The team added the sound of the bus to its collection of examples. In the second year, volunteers confirmed a genuine discovery. A small owl, previously known only from a neighboring valley, was hunting near a stream late at night.
Lee continues to make his early morning visits. He says the recordings help him decide where to look, while his time in the forest helps him understand what the machines have heard.`,
`What was a weakness of Lee's original method?|It covered only a small part of the day.|It required expensive devices.|It ignored birds near his home.|It was used only once.|原来只在清晨观察，缺少其他时段的信息。
What made the computer's first report doubtful?|The supposed bird normally lived far away.|The program found no birds at all.|The recorders worked only at night.|The team lacked time to listen.|报告中出现海鸟，森林距海很远。
What was mistaken for a bird call?|A vehicle stopping|A school bell|Running water|A child's voice|相似声音来自公交车刹车。
How did the volunteers improve the research?|They checked selected recordings.|They stopped all bus services.|They moved the school.|They replaced every recorder.|对异常和部分随机记录进行人工核对。
Which statement best reflects Lee's view?|Observation and technology can support each other.|A computer should replace all fieldwork.|Rare birds should be studied only at sunrise.|Local knowledge is no longer necessary.|最后一段强调机器和实地观察互补。`);
read(B,'Where inventions begin',`A metal handle on a heavy door may seem an unlikely subject for a university course. Yet every year, engineering students at North College spend their first week studying doors. They measure the force needed to open them, photograph the marks left by people's hands and watch how visitors manage when carrying bags.
The exercise began after a student designed a beautiful automatic door for a community center. On opening day a power cut left the entrance almost impossible to use. The designer had included a manual control, but it was placed above the reach of a person sitting in a wheelchair. The drawings had been checked many times. Nobody had tried to use the entrance with the electricity turned off.
Today students are given a strict limit on materials. They have to make a working model from wood, string and cardboard before using the college's electronic equipment. This seems old-fashioned to some students, who have spent years learning to use design software. According to their tutor, cheap materials make it easier to throw a bad idea away. People become attached to a polished design long before they know whether it works.
At the end of the week, groups exchange models without giving instructions. A group can ask its visitors what they are thinking, but it cannot explain what they are supposed to do. The students soon discover that what looks like an obvious handle to the designer may look like decoration to everyone else. Their final report describes what went wrong and how they would change it.`,
`What do students examine at the beginning of the course?|How people use doors|How community centers raise money|How electricity is produced|How bags are manufactured|学生观察门的实际使用方式。
What failed during the power cut?|Some users could not reach the manual control.|The building lost its roof.|No manual control had been provided.|The drawings disappeared.|手动控制装置的位置让部分人够不着。
Why does the tutor favor cheap materials?|Students can more easily abandon weak ideas.|They look better in photographs.|Software is no longer available.|They make every model permanent.|投入少就不容易舍不得抛弃不好的设计。
What are groups forbidden to do during testing?|Tell visitors how to use the models|Observe visitors|Ask visitors about their thoughts|Exchange their models|测试者不能得到操作说明。
What is the central purpose of this course activity?|To test designs from the user's point of view|To reward the most attractive design|To discourage teamwork|To teach electrical repair|观察使用过程、交叉测试都为了检验用户体验。`);
read(B,'The cost of a free evening',`Two years ago a small cinema introduced a free screening on the last Tuesday of every month. The aim was to make independent films available to people who could not normally afford an evening out. Tickets could be reserved online a week in advance. Within minutes of each release, all two hundred seats were taken.
The manager was pleased until she looked more closely at the audience. On some evenings as many as seventy seats were empty when the film began. The same names appeared on the booking list every month, while people who worked away from a computer rarely got a ticket. A free reservation was easy to make and just as easy to forget.
The cinema considered charging a small deposit that would be returned on arrival. A community group pointed out that this would still require access to a bank card. Instead, half the tickets were held back for callers and visitors on the day of the screening. Everyone with an online reservation received a message that morning with a button for returning an unwanted ticket.
The first month under the new system was confusing. Several regular customers complained that they could no longer plan a visit with a large group of friends. By the third month, however, the number of empty seats had fallen below fifteen. A short survey also found that a much larger share of the audience was visiting the cinema for the first time.
For the manager, the most encouraging result was a handwritten note from a night worker. He had finally seen a film that his daughter had been talking about for weeks.`,
`What was the original purpose of the free screenings?|To widen access to independent films|To show only children's films|To advertise expensive memberships|To replace all Tuesday performances|首段说明希望降低观影门槛。
What problem did the booking list reveal?|Reservations were concentrated among repeat users.|There were fewer than seventy seats.|People never booked in advance.|Visitors disliked online payments.|名单上经常出现相同的名字。
Why was the deposit idea dropped?|It could exclude people without bank cards.|The bank demanded higher charges.|The manager wanted to sell more food.|Customers wanted a larger deposit.|押金制度仍需要银行卡，会造成新的门槛。
What did the morning message allow people to do?|Return tickets they no longer needed|Choose a different film|Invite a large group for free|Pay the deposit online|消息里的按钮允许归还不需要的票。
What evidence suggests the new system met its aim?|More newcomers attended and fewer seats were empty.|Every customer approved of the change.|Online bookings closed in seconds.|The cinema raised ticket prices.|空座变少，初次到访者比例增加，两项变化支持目标。`);
match(B,`A. Rose — When customers call, I can often find the answer in seconds. I still ask them to explain what happened before I offer advice. Otherwise I sometimes solve a different problem from the one they actually have.
B. Alan — I used to answer every message as soon as it appeared. Now I set aside two periods a day for email and keep the rest of my time for writing. My colleagues know how to reach me in an emergency.
C. Lisa — Before I leave the office I write down the very first thing I need to do tomorrow. It might be as simple as finding an address. Starting with a clear action saves me a surprising amount of time.
D. Andy — I take a new colleague to lunch each Friday. I have learned more about the work of other departments from these conversations than from any of our formal reports.
E. Jean — After a project ends, we discuss one decision that turned out well and one we would change. We keep these notes with the project files so that another team can benefit from our experience.`,
'Plan the next morning in advance|Learn through informal contact|Share lessons after a project|Use automatic replies for all calls|Understand a request before acting|Protect time for concentrated work|Keep every decision private',
`Rose|Understand a request before acting|先问清楚问题，再提出解决方案。
Alan|Protect time for concentrated work|集中处理邮件，保留连续写作时间。
Lisa|Plan the next morning in advance|下班前列出次日第一步。
Andy|Learn through informal contact|借午餐交流了解其他部门。
Jean|Share lessons after a project|项目结束后留下得失经验供其他团队参考。`);
cloze(B,`A group of students wanted to find out how much food their school was throwing away. For a week they stood beside the kitchen door and [46] the food left on each tray. They were surprised to discover that the largest share of the waste came from a dish that most pupils said they [47].
A closer look provided an explanation. The portions were exactly the same [48] for every child, although the youngest pupils were six years old and the oldest were twelve. The kitchen staff agreed to [49] two serving sizes. Anyone who was still hungry could come back for more.
The results were [50] almost immediately. In the second week, the total weight of wasted food fell by a [51]. The cost of ingredients also went down. Some parents worried that their children might be getting too [52] to eat. To answer this concern, teachers kept a [53] of how many pupils asked for a second helping. Most requests were made on sports days.
The students have now been invited to [54] their findings to another school. Their first piece of advice is to collect facts before deciding what the real [55] is.`,
'record|liked|little|offer|visible|weighed|third|heavy|present|size|problem|waited|quiet|choice|later',
`[46]|weighed|用餐盘上的剩余食物称重，后文提到总重量。
[47]|liked|浪费最多的竟是学生表示喜欢的菜。
[48]|size|the same size 指相同的分量。
[49]|offer|offer two serving sizes 表示提供两种分量。
[50]|visible|效果很快就能看到。
[51]|third|fell by a third 表示下降了三分之一。
[52]|little|too little to eat 表示吃得太少。
[53]|record|keep a record of 是记录某事的固定搭配。
[54]|present|present findings 表示展示研究结果。
[55]|problem|先收集事实再判断真正的问题。`);
B.essay={title:'Where students prefer to study',years:['2022','2025'],chart:[['Home',55,35],['Library',25,40],['Café',20,25]],unit:'%',target:120,prompt:'The chart reports two surveys of students at Lakeside College. Write about 120 words to describe the changes, explain one possible cause and suggest how the college could respond.',model:`In 2022, more than half of the students in the survey preferred to study at home. By 2025, this share had dropped from 55 to 35 percent. The library became the most popular choice, attracting 40 percent of respondents compared with a quarter in the earlier survey. Cafés also gained a little ground.\nOne possible reason is that students increasingly need to work together. A shared table at the library can be more convenient than a small room at home. The college could provide more rooms for group projects while keeping quiet areas for individual study. Before spending money on new furniture, it should also ask students which facilities they use most and when they have difficulty finding a seat.`};
