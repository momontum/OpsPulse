'use strict';
// Each block is an original thematic unit. IDs must stay stable across updates.
// For choice tasks the key precedes the distractors. Display order is mixed below.
const syllabusTypes = [
  ['听力选择','听力 A','听对话或独白，抓住转折、意图和细节。',4],
  ['听力填空','听力 B','听两遍，根据提纲每空填一个英文单词或数字。',5],
  ['阅读理解','阅读 A','阅读短文，区分事实、推断和作者态度。',5],
  ['观点匹配','阅读 B','把五个人的观点与七个概括配对，有两项多余。',5],
  ['选词填空','阅读 C','从十五个词中选十个，兼顾词性、搭配和上下文。',10],
  ['图表写作','写作','读图、比较关键数据，再评论原因并给出建议。',1],
  ['短文朗读','口试 A','先通读，再录音朗读。注意意群、重音和停顿。',1],
  ['讨论协商','口试 B','听搭档的意见，比较方案，商量出双方能接受的安排。',1],
  ['个人陈述','口试 C','根据提示卡描述场景，表达个人观点并说明理由。',1]
];
const syllabusBank = {};
const syllabusThemes = [];
function addTheme(code, stage, topic, raw) {
  const sections = raw.trim().split(/\n\n+/).map(b=>b.split('\n').map(s=>s.trim()));
  const [listen, note, read, match, gap, chart, talk, card] = sections;
  const idx = syllabusThemes.length;
  syllabusThemes.push({code, stage, topic});
  function put(kind, fields) {
    const id = code+'_'+kind;
    syllabusBank[id] = Object.assign({id, kind, level:stage, topic, title:syllabusTypes[kind][0]+' · '+topic}, fields);
  }
  function rotate(items, offset) {
    const cut = [1,3,0,2,3,2,0,1,0,3,1,2,2,0,3,1][offset%16];
    return items.slice(cut).concat(items.slice(0,cut));
  }
  for (const [kind, lines] of [[0,listen],[1,note],[2,read]]) {
    const questions = lines.slice(1).map((s,i)=>{
      const [prompt,answer,...rest] = s.split('|');
      const why = rest.pop();
      return {prompt,answer,why, options:kind===1?null:rotate([answer,...rest],i+kind*3+idx*5)};
    });
    put(kind,{passage:lines[0],questions});
  }
  const views=match.slice(0,5).map(s=>s.split('|'));
  const matchPool=views.map(row=>row[1]).concat(match[5].split('|')).sort();
  put(3,{passage:views.map((row,i)=>['Amy','Ben','Cara','David','Ella'][i]+' — '+row[0]).join('\n\n'),
    pool:matchPool, questions:views.map((row,i)=>({prompt:['Amy','Ben','Cara','David','Ella'][i],answer:row[1],why:row[2]}))});
  const gaps=[];
  const passage=gap[0].replace(/\[([a-z]+)\]/g,(_,answer)=>{
    const n=gaps.length+1;
    gaps.push({prompt:'第 '+n+' 空',answer,why:gap[2].split('|')[n-1]});
    return '['+n+']';
  });
  put(4,{passage,questions:gaps,pool:gaps.map(q=>q.answer).concat(gap[1].split(' ')).sort()});
  const [heading, ...rows]=chart[0].split('|');
  put(5,{type:'w',target:120,years:['2022','2025'],chart:rows.map(row=>{
    const [label,a,b]=row.split('/');
    return [label,+a,+b];
  }),unit:'%',heading,prompt:'In about 120 words, describe the changes shown in the chart, explain a possible reason and make a practical suggestion.',
    hint:'开头概括变化，再比较两组比例。用 may 或 might 区分原因推测与数据事实。',
    list:['准确比较两个年份和至少两组数据','解释可能原因，提出具体建议','检查时态、衔接和拼写'],model:chart[1].replace('~','\n\n')});
  put(6,{type:'s',target:90,prompt:read[0],model:read[0],hint:'先听示范，按标点和意群停顿，再独立录音。',
    list:['读清数字和关键词','按意群停顿，没有逐字断开','回听录音或独立复读一遍']});
  for (const [kind,lines] of [[7,talk],[8,card]]) {
    put(kind,{type:'s',target:90,prompt:lines[0],model:lines[2],partner:kind===7?lines[1]:'',
      hint:kind===7?'先回应搭档，再提出替代方案。用 What if we …? 征求意见。':lines[1],
      list:kind===7?['回应搭档的顾虑','比较方案并说明理由','确认共同决定与下一步']:['交代主要人物和场景','描述至少两个细节','表达观点并给出理由']});
  }
}

addTheme('books',0,'社区书屋',`
Welcome to our book exchange. You may remember that we used to meet at the cafe. From this month we will use the hall behind the library because the cafe is too small. The doors open at nine, but please arrive at eight thirty if you have offered to help. Bring up to three books. For each book, we give you a ticket. You can spend it today or keep it for our next meeting. Children's books are especially welcome. Please leave old magazines at home.
Why has the meeting place changed?|The group needs more room.|The cafe has closed.|The library is being repaired.|The cafe is too expensive.|too small 说明原来空间不足。
Who should come early?|Volunteers|All readers|Parents|Cafe staff|offered to help 指主动帮忙的人。
What can a reader do with a ticket?|Use it next time|Buy a drink|Pay a fine|Get three books at once|keep it for our next meeting 表示可以留到下次使用。
What should visitors avoid bringing?|Magazines|Books for children|Three books|A ticket from last time|结尾特别要求把旧杂志留在家里。

Is the reading club still meeting on Tuesday? No, we moved it to Friday. Meet us on the second floor, in room twelve. Do I need to buy a book? No, we will lend you one. Just bring a pencil to mark your own notes. How long will we read? For thirty minutes. Then we'll discuss the story in the garden.
New meeting day|Friday|Tuesday 是原来的时间，moved it to 引出新安排。
Room number|12|twelve 表示 12，second 指楼层。
Bring a …|pencil|书可以借，笔需要自带。
Reading time in minutes|30|thirty minutes 是阅读时长。
Place for discussion|garden|读完后去花园讨论。

The small library on Hill Street used to close at five. For people like Nina, who left work at six, a library card was almost useless. In March the library tested a new idea. On Wednesdays it opened two hours later in the morning and stayed open until seven in the evening. No extra staff were needed. Nina began to bring her son after dinner. They were surprised to find that the quietest place in the building was now the children's room. Many adults were busy asking for help with online forms downstairs. After six weeks, the library asked visitors what they thought of the change. Most liked the evening hours, but some older readers missed their morning newspapers. The library kept the new hours and arranged for a nearby shop to keep a copy of each paper for morning readers.
Why did Nina rarely visit before March?|She finished work too late.|She had lost her card.|She lived too far away.|She disliked reading.|她六点下班，而书屋五点就关门。
How did the library avoid hiring more staff?|By moving opening hours|By closing the children's room|By selling newspapers|By asking visitors to work|早晨推迟两小时开门，把工时移到傍晚。
What surprised Nina and her son?|The children's room was very quiet.|The building was closed.|An adult borrowed their card.|Dinner was served downstairs.|surprised 后的 quietest 是直接依据。
What did some older readers want to do?|Read papers in the morning|Learn to fill in forms|Take books to a shop|Read to children at night|missed 在此表示怀念原来早读报纸的安排。
What is the main idea?|A library adapted its service to different readers.|A shop took over a library.|Reading habits never change.|Longer hours require more workers.|调整开放时间，并借助商店照顾早读者，体现兼顾不同需求。

I can read on the bus, but small print makes my eyes tired. Bigger letters would help.|Offer large-print editions|bigger letters 对应大字版。
I never notice a due date until it is too late. Please send me a message the day before.|Remind readers about returns|due date 和 message 指还书提醒。
My daughter likes stories, but she is not ready to read alone. Could someone read aloud on Saturdays?|Hold weekend story sessions|周六听人读故事。
I enjoy a book more when I can talk about the ending with others.|Start a discussion club|talk about the ending 强调交流。
I often pass the library after it closes. I just need somewhere safe to leave my books.|Install an outdoor return box|闭馆后放书，需要还书箱。
Sell books at lower prices|Add parking spaces

Our class decided to [build] a tiny library near the gate. A local shop gave us a wooden [box] with a glass door. We painted it [blue] to match the school colours. Each of us brought a book from [home]. We put the books on two [shelves] and left a notebook inside. Readers can [write] their names there. The library is [open] every day, even on Sundays. We check it [often] because rain may get in. So far, only one book has gone [missing]. We hope more people will [share] their favourite stories with us.
carefully returns cloth closed reads
decide to 后接动词原形，意为建造。|有玻璃门的木箱。|paint 后用颜色作宾补。|from home 指从家里带来。|two 后接复数名词，书放在架子上。|在本子上写名字。|even on Sundays 表示每天开放。|表示检查频率。|go missing 表示不见了。|share … with … 表示与人分享。

Preferred library service|Evening visits/20/45|Home delivery/30/35|Morning visits/50/20
The chart shows how readers' favourite library services changed between 2022 and 2025. In 2022, half of the people preferred morning visits. Three years later, only 20% chose that option. Evening visits became the most popular choice, rising from 20% to 45%. Home delivery also gained five percentage points.~One possible reason is that many readers work during the day. They may find it easier to visit the library on their way home. I suggest keeping the library open later twice a week. It should also keep some morning hours for older readers. A short survey after three months could show whether the new opening hours suit both groups.

Plan a reading club with a partner. Choose Saturday morning or Friday evening and agree on a place.
I work late on Fridays, but the library is crowded on Saturday mornings. What can we do?
I understand that Friday would be difficult for you. What if we meet at ten on Saturday in the community room instead? It is close to the library and we can book it. Could you check the room while I ask people to bring a short story?

A child is reading to her grandfather in a park. He points to a picture while she turns the page. Describe the scene and discuss reading together.
从人物、动作说到一起阅读的好处。
In the park, a little girl is sharing a book with her grandfather. He points to a picture, perhaps to ask a question. She looks ready to turn the page. I think reading together can make difficult words easier to understand. It also gives people of different ages something to talk about.
`);

addTheme('bus',0,'公交出行',`
Good morning, passengers. The bridge is closed for repairs, so this bus will go along River Road today. The journey will take about ten minutes longer. If you are going to the hospital, please stay on the bus. We will stop at its south gate. For the museum, get off at the next stop and cross the square. Our driver has a map for anyone who needs one. The usual service should return on Monday, if the work finishes on time.
Why is the bus taking a different route?|A bridge is being repaired.|There is a race.|The driver is lost.|A new service has started.|closed for repairs 指维修封闭。
How much extra time is expected?|Ten minutes|Half an hour|An hour|Five minutes|ten minutes longer 是多用的时间。
What should hospital visitors do?|Remain seated until the hospital stop|Cross the square now|Change buses|Walk from the museum|stay on the bus 是给去医院的乘客的提示。
What does the speaker suggest about Monday?|The return to normal depends on repairs.|All journeys will be free.|The museum will move.|The bridge will definitely remain closed.|if 引出条件，恢复时间尚未确定。

I'd like a travel pass for my daughter. How old is she? She's fourteen. Then she needs the student pass. It costs eighteen pounds a month. Can I pay by card? Yes. We need a recent photo, too. Will you post it to us? No, please collect the pass at the station on Thursday.
Age of passenger|14|fourteen 是年龄。
Pass type|student|student pass 是学生票。
Monthly price in pounds|18|eighteen 是月费，注意与年龄区分。
A recent … is required|photo|a recent photo 指近照。
Collection day|Thursday|on Thursday 说明领取日期。

Every morning a long line of cars formed outside Park School. Some families lived less than a kilometre away, but parents worried about the busy road. One teacher suggested a walking bus. It had no wheels. Instead, two adults walked with a group of children along a fixed route. The group stopped at three street corners to pick up more children. During the first week only six students joined. Then a girl drew a map showing the safest places to cross the road. The school sent it to every family. By the end of the month, twenty students were walking together. One unexpected result was that older children started helping younger ones learn their addresses. The teacher now wants to add a second route, but she needs two more adults before she can start.
Why did some nearby families drive to school?|They were worried about traffic.|They lived on a hill.|The children had heavy bags.|The road was too long.|parents worried about the busy road 说明安全顾虑。
What was the walking bus?|Children walking with adults|A bus with a teacher as driver|A road safety film|A school sports activity|It had no wheels 提示这是结伴步行。
What did the map show?|Safe crossing points|Where cars could park|Children's addresses|The new bus fare|safest places to cross 对应过街点。
What surprised the teacher's group?|Children helped others remember addresses.|All parents stopped driving.|The school closed a road.|Children learned to drive.|unexpected result 后点明意外收获。
What is needed for a second route?|More adult helpers|A larger vehicle|An extra month of lessons|A map of the school|two more adults 是开新路线的条件。

When I get off the train at eleven at night, the last bus has already left.|Run a later bus|末班车太早。
I can hear the stop names, but my friend cannot. A screen would help her.|Display stops in writing|screen 是文字显示屏。
It is hard to stand in the sun while waiting for a bus in July.|Provide shade at stops|夏天等车需要遮阳。
The wait between buses is fine. What I need is a ticket that also works on trains.|Introduce a shared ticket|also works on trains 指通用票。
My father uses a wheelchair and finds the steps too high.|Use buses with lower floors|台阶高影响轮椅使用者。
Increase the speed limit|Paint buses brighter colours

On Sunday I took a [bus] to the lake. At the station I bought a return [ticket] and asked when the last bus would [leave]. I chose a [seat] by the window. The driver waited until everyone was [ready] before starting. We went [through] a long tunnel and then crossed a bridge. I nearly missed my [stop] because I was looking at the birds. Luckily, a woman pointed to the [sign] with the name of the lake. I thanked her and stepped [off] the bus. The water was only a short [walk] away.
driving wide slowly under takes
take a bus 表示乘公交。|return ticket 为往返票。|would 后接原形，询问发车。|窗边座位。|be ready 表示准备好。|穿越隧道内部用 through。|miss one's stop 是坐过站。|标有地名的是路牌。|step off 表示下车。|a short walk away 表示走一小段路就到。

Travel to school|Bus/30/40|Walk/20/35|Car/50/25
The chart compares how students travelled to school in 2022 and 2025. In 2022, going by car was the most common choice, at 50%. By 2025, the figure had fallen to 25%. Meanwhile, the share of bus users rose from 30% to 40%, and walking gained fifteen percentage points.~Safer crossings may have encouraged families to walk. A more frequent bus service could also explain the change. I suggest asking parents which roads they still find dangerous. The school could then work with local people to improve those crossings. This would help children who live nearby and reduce the number of cars at the school gate.

Plan a day trip. Choose a bus or a train and agree on a meeting point.
The train is faster, but the station is quite far from my house.
The bus leaves from our street, so we could avoid the trip to the station. It is also cheaper. How about meeting at the corner shop at eight? If you agree, I will check the return bus tonight.

At a bus stop a teenager is helping an older passenger read a route map. A bus is coming. Describe the scene and comment on public transport.
描述站牌、两个人的动作，以及如何帮助乘客。
A young person is pointing at a route map while an older man looks closely at it. A bus is coming, so they may be checking its number. Clearer signs and larger letters could help passengers travel independently. People can also help by giving simple directions.
`);

addTheme('food',0,'校园餐厅',`
Tomorrow our school kitchen will test a new lunch service. You will still collect your food at the usual counter. The difference is that you can now choose a small or a regular meal. Both cost the same, and you can ask for more rice free of charge. We are trying to reduce the food left on plates. Last week we threw away much more rice than vegetables. After lunch, please put a green card in the box if you liked the service or a yellow one if you have a suggestion.
What will be new tomorrow?|A choice of meal sizes|A new dining room|A later lunch hour|A different counter|可以选择分量，取餐处不变。
Why is the change being made?|To waste less food|To earn more money|To shorten lessons|To sell more vegetables|reduce the food left 指少剩饭。
What was wasted most of the two foods mentioned?|Rice|Vegetables|Milk|Bread|much more rice than vegetables 比较两种剩菜。
Which card is for a suggestion?|Yellow|Green|Blue|Red|末句区分满意与建议两种卡片。

Are there any places left on the cooking course? Yes, we have space on Sunday. The class starts at ten and lasts two hours. What will we make? Bread, using a family recipe. Should I bring anything? You need an apron. We supply everything else. Call Mrs Green if you need to cancel.
Day of class|Sunday|有空位的是周日。
Starting hour|10|at ten 是开始时间。
Duration in hours|2|lasts two hours 指持续时间。
Food to make|bread|听清课程内容 Bread。
Item to bring|apron|围裙需要自备。

On her first day at a new school, Lucy ate lunch alone. She wanted to talk to someone but did not know how to start. A month later, when she knew more people, she suggested putting a special table near the window. Anyone who sat there was happy to meet someone new. At first, nobody used it. Lucy asked two classmates to join her there and brought a small box of cards. Each card had a simple question about music, sport or a favourite meal. Soon there was a line for the table. The school has now put a box on every table. Lucy is pleased that the special table is no longer needed. Students can start a conversation wherever they sit.
What was difficult for Lucy at first?|Starting a conversation|Choosing food|Finding the school|Reading the menu|首段说明不知道如何开口。
What did sitting at the special table mean?|Being willing to meet others|Needing a quiet place|Ordering a special meal|Waiting for a teacher|happy to meet someone new 是该座位传递的信号。
Why did Lucy bring cards?|To give students things to talk about|To play a guessing game|To collect meal orders|To teach spelling|卡片上的简单问题用于破冰。
What does “there” in “join her there” refer to?|The table by the window|Her old school|A sports centre|The school office|上文的 it 和 there 都指特别设置的餐桌。
Why is Lucy pleased at the end?|Her idea now works throughout the room.|She gets a free meal.|She can eat alone again.|The cards have been removed.|每张桌子都有卡片，交谈不再依赖特定座位。

I like to know what is in a dish before I order. The names alone tell me very little.|List the ingredients|询问菜里有什么。
The food is fine, but the queue at the place where we pay is too long.|Open another checkout|pay 的地方就是收银处。
A full meal is too much for me. I wish I could order half.|Offer smaller portions|half 暗示减小份量。
I bring my own lunch. It would be nice to have somewhere to warm it up.|Make a microwave available|自带午餐需要加热。
On sunny days, why stay inside? The yard is empty at noon.|Set up outdoor tables|yard 与 inside 构成对比。
Hire a new cook|Serve dinner later

Every Friday, our class runs a small fruit stand. We [buy] fresh fruit from a nearby farm and wash it in clean [water]. Before we start, our teacher shows us how to [cut] apples safely. We put the pieces into paper [cups]. Each cup costs the [same] amount, so customers can pay quickly. At noon the line gets very [long]. Two students [collect] the money while others serve the fruit. We always keep a [record] of our sales. At the end of the month, we use the money to [pay] for seeds. We grow vegetables in the school [garden].
cheap brings over loudly cooking
buy … from … 向某处购买。|清水洗水果。|how to cut 表示如何切。|纸杯装水果。|the same amount 表示等额。|队伍长用 long。|collect the money 收款。|keep a record of 记录。|pay for 是固定搭配。|garden 是种菜的地方。

Favourite lunch choice|Rice/50/35|Noodles/35/40|Salad/15/25
The chart shows the lunch choices of students in two different years. Rice was the favourite in 2022, when half the students chose it. In 2025, its share fell to 35%. Noodles moved into first place at 40%, while salad rose from 15% to 25%.~One possible reason is that the school introduced more kinds of salad. Students might also prefer meals that are quick to eat before afternoon activities. The kitchen should offer small samples of new dishes and ask students what they like. This could help the school plan how much food to prepare and avoid throwing away meals at the end of the day.

Choose a class picnic menu. Discuss fruit, sandwiches and hot soup, then divide the work.
I like soup, but how will we keep it hot on the way to the park?
That is a good point. Sandwiches are easier to carry, and we can add some fruit. Would you bring apples while I prepare the sandwiches? Let's ask our classmates what fillings they like before we go shopping.

A cook places a tray of small bowls beside a sign offering free second helpings. Students are waiting in line. Explain the idea and give your view.
用 small portions 和 second helpings 描述画面。
The cook is offering small bowls of food. A sign says students can come back for more without paying again. This seems a sensible way to reduce waste because people have different appetites. I would make sure the second queue moves quickly so everyone has enough time to eat.
`);

addTheme('repair',1,'维修工坊',`
Thank you for joining our repair workshop. Last year we fixed eighty lamps and saved many small tables from being thrown away. This time we are doing something different. Instead of leaving your things here and coming back later, you will sit beside a volunteer and learn to do part of the work yourself. We cannot promise that every item will work again. Sometimes the most useful thing we can do is explain why a repair would cost more than a replacement. There is no charge for advice, although you will have to pay for any new parts. Before you leave, please tell us one thing you would feel confident doing on your own.
What has changed at the workshop?|Owners help with the repair.|Only tables are accepted.|Volunteers charge by the hour.|Owners must return next week.|instead of 后对比了放下物品和亲自参与。
What can the workshop offer if a repair is too expensive?|An explanation of the costs|A free replacement|A new lamp|A refund for old parts|志愿者会解释修理为何不划算。
What must visitors pay for?|New parts|Advice|A seat|An application form|although 之后是收费的例外。
What does the final request suggest?|The organisers value practical learning.|The organisers want to sell tools.|The workshop is ending permanently.|Visitors must pass an exam.|询问能独立完成的事情，重视技能获得。

I'm calling about the bike workshop. Is it at the sports centre again? Actually, we're using the college garage this time. How many people can come? We have tools for sixteen. Do I need my own bike? Yes, please bring it, and remember a towel in case it rains. When does registration close? On Wednesday. The fee is six pounds and includes a new light. That's less than I paid for a light last year!
Location at the college|garage|这次改在学院车库。
Maximum number of participants|16|tools for sixteen 由工具数量判断上限。
Bring a bike and a …|towel|提醒雨天带毛巾。
Registration deadline|Wednesday|close 在这里指截止。
Item included in the fee|light|six pounds 已经包含一盏车灯。

When a repair club opened in West Town, the organisers expected people to bring in expensive appliances. Instead, the first visitor arrived with a wooden toy worth very little. His daughter had played with it as a child and now wanted it for her own son. A volunteer spent an hour making a new wheel. The visitor was delighted, but the club's report described the repair as a saving of just two pounds. Several members began to question how they measured success. They still recorded the cost of each repair, but they also invited visitors to write a sentence about why the object mattered. These notes, displayed beside photographs, attracted more volunteers than any of the club's earlier advertisements. The organisers now include a selection in their annual report, alongside the figures that local officials need to decide whether to continue funding the project.
What surprised the organisers?|The first item had little market value.|A machine cost too much to fix.|A visitor refused to wait.|Children joined the club.|开头的 expected 和 instead 形成反差。
Why was the toy important?|It connected three generations.|It was a rare model.|It earned a large profit.|It came from another country.|父亲、女儿和外孙构成三代人。
What was wrong with the original report?|It missed the personal value of repairs.|It included too many photos.|It overstated the time spent.|It failed to mention prices.|两英镑无法反映情感价值。
What does “a selection” refer to?|Some of the visitors' notes|A group of broken toys|The older advertisements|The funding decisions|前文 These notes 是选择的对象。
What is the writer's central point?|Stories and figures can complement each other.|Financial reports should be abandoned.|Only expensive objects deserve repairs.|Officials should volunteer at clubs.|末句 alongside 表示两种记录并用。

I can follow a demonstration at the workshop, but by the time I get home I have forgotten half the steps.|Provide instructions to take away|需要可以带走的操作说明。
Tools are expensive and I only need a drill once a year.|Create a tool lending service|偶尔使用，借用比购买合适。
The newspaper lists successful repairs. I'd learn just as much from hearing what went wrong.|Discuss unsuccessful attempts|what went wrong 指失败经验。
Standing for an hour at a high bench is hard for me. Could I work sitting down?|Provide lower work surfaces|需要适合坐姿的工作台。
My only free time is after the shops close on weekdays.|Hold evening sessions|工作日店铺关门后才有空。
Sell finished products online|Publish a list of donors

At a repair event, the first step is to [identify] the problem. A volunteer will ask for a brief [description] of what happened. It is [helpful] to bring the original instructions if you still have them. A simple fault can often be fixed with the right [tools]. However, a spare part may have to be ordered [separately]. Before spending money, you should [compare] the cost of repair with the price of a new item. Some objects have special [value] because they remind us of a particular person. Even if a repair is [impossible], the visit may still be useful. You might discover a way to reuse the [remaining] parts or learn how to [avoid] the same mistake in future.
borrows monthly widely damage recently
identify the problem 找出问题。|brief 修饰名词，后接 of what happened。|it is helpful to 表示这样做有帮助。|with 表示借助合适的工具。|单独订购用副词 separately。|compare A with B 比较两者。|回忆体现特殊价值。|even if 表示即使修不好。|remaining parts 是剩余零件。|avoid the same mistake 避免重犯。

First response to a broken item|Repair/25/45|Replace/60/35|Store/15/20
The chart compares people's first response when something broke. In 2022, 60% preferred to replace the item, while only a quarter tried to repair it. By 2025, repair had become the leading choice at 45%. The share of people who kept the broken item without acting rose slightly, from 15% to 20%.~Local workshops may have made repairs easier and less expensive. However, the increase in storage suggests that some people still struggle to find suitable help. I would recommend publishing a list of repair services with typical prices. People could then compare the options before deciding whether to buy a replacement or keep the old item.

The club can buy more tools or offer free lessons. Discuss the benefits and agree on a plan for new members.
We have enough tools for experienced people, but beginners often wait for help.
You're right that beginners need attention. More tools would let people work at the same time, but tools alone won't teach them. Why don't we spend most of the money on two introductory lessons and borrow extra tools for those days? We can review the waiting time afterwards.

A woman guides a boy as he fixes a wooden wheel. An unused new toy sits in a box. Describe the scene and explain why someone might repair an old toy.
先说可见细节，再用 perhaps 推测玩具的意义。
A boy is holding a wooden wheel while a woman shows him where it goes. A new toy is still in its box. Perhaps the old one belonged to someone in the family. Repairing it gives the boy a chance to learn a skill and hear the story behind it.
`);

addTheme('river',1,'河岸观察',`
When we planned our river survey, I assumed we would need people with a background in science. In fact, what we needed most was a regular group of patient observers. Last Saturday, for example, a family spent twenty minutes watching a single bend in the river. They noticed that plastic bottles collected there whenever the wind came from the west. We had been cleaning the opposite bank every week. Their report made us move one collection point. If you join us, please photograph what you see before picking anything up. An empty riverbank makes a lovely picture, but it tells us very little about where the rubbish came from.
Which quality matters most to the speaker?|Patience|Physical strength|Scientific training|Experience in photography|in fact 引出实际需要的素质。
What did the family discover?|Wind affected where bottles gathered.|Most bottles came from one factory.|The water was too deep.|The opposite bank was crowded.|whenever 把瓶子聚集和风向联系起来。
What did the organisers change?|The site of a collection point|The day of the survey|The membership fee|The camera equipment|move one collection point 表示调整位置。
Why take pictures before cleaning?|To record the pattern of rubbish|To make an attractive poster|To identify volunteers|To count the birds|清理后的照片会丢失垃圾分布线索。

Could you confirm the plan for our river walk? Yes, we meet at the fountain, not the footbridge, at eight. The walk covers seven kilometres. I'm bringing a camera. Good, but a notebook is essential because we need written records. Which team am I on? The orange team. Your leader will be Peter, who normally works at the museum. We'll finish there for a short talk.
Meeting point|fountain|not the footbridge 排除旧地点。
Distance in kilometres|7|seven kilometres 是距离，eight 是时间。
Essential item for records|notebook|written records 需要笔记本。
Team colour|orange|orange 修饰 team。
Final venue|museum|there 回指领队工作的博物馆。

A city council asked residents to count birds along the river before and after a new path opened. The first results looked alarming. People reported almost twice as many birds before construction. Yet a closer look at the notebooks revealed a difference that had little to do with the path. In spring, most volunteers had counted birds just after sunrise. By autumn, when mornings were colder, many had waited until lunchtime. A group of students offered to repeat the autumn survey. They visited each site twice on the same day, once early and once at noon. Their morning totals were consistently higher. The students did not claim that the path had no effect. They simply argued that the original comparison could not tell the council how large that effect was. Next year, observers will be given a fixed time as well as a location.
What initially worried the council?|Fewer birds were reported after construction.|The river path cost too much.|Residents refused to help.|Students lost their notebooks.|比较前后数量，后期报告数减少。
Why did some volunteers start later?|The weather was colder.|The sites had moved.|The path was closed.|They had attended a lecture.|when mornings were colder 解释时间差。
How did students improve the survey?|They compared two times at the same sites.|They counted only in spring.|They asked more residents for opinions.|They studied another river.|同一天同一地点两次观察，控制地点差异。
What does “consistently” mean here?|Regularly across observations|By a very large amount|Without any preparation|Only on the first day|强调多次观察都呈现这一趋势。
What conclusion did the students draw?|The original evidence was insufficient.|Construction had no effect.|All birds had returned.|No more surveys were needed.|末段明确没有断言毫无影响，而是质疑证据。

I have seen the list of birds but cannot tell which is which. A picture beside each name would help.|Add an illustrated guide|picture beside each name 对应图鉴。
My notes got wet last time and the ink ran. I want a way to record sightings on my phone.|Offer digital reporting|手机记录能避免纸张淋湿。
We meet after lunch, when the birds are less active. Why not try dawn?|Start earlier in the day|dawn 指黎明。
I would feel safer if someone walked beside me on the quieter stretches.|Pair volunteers on isolated routes|希望在僻静路段结伴。
We send in our figures but never find out what difference they make.|Share the survey results|希望了解数据的用途和结果。
Charge an entrance fee|Move the survey indoors

A river is a [shared] resource, so keeping it clean requires cooperation. Local families can [reduce] waste by carrying bottles that can be used again. Shops can offer a small [discount] to customers who bring their own cups. Volunteers meet [regularly] to collect rubbish along the bank. They also [sort] it into groups to find out which materials are most [common]. The results provide useful [evidence] for the council. Last month, for example, it decided to [install] more bins near the bridge. Since then, the path has looked much [cleaner]. The team will continue to [monitor] the area to see whether the improvement lasts.
carelessly distance predicts portable avoid
shared resource 指共享资源。|reduce waste 减少废物。|offer a discount 给予折扣。|修饰 meet，强调定期。|sort … into groups 分类。|most common 最常见。|provide evidence 提供依据。|安装垃圾箱用 install。|much 后用比较级。|monitor the area 持续观察。

Main use of the river path|Exercise/45/50|Commute/15/30|Leisure/40/20
The chart presents the main reasons people used the river path in 2022 and 2025. Exercise remained the most common purpose, rising from 45% to 50%. The share of commuters doubled from 15% to 30%. In contrast, the proportion visiting mainly for leisure fell by twenty percentage points.~A new connection to the town centre might have made the path more convenient for people travelling to work. The change could also create tension between cyclists in a hurry and visitors who want to relax. I suggest marking separate areas for different users near the busiest entrances. The council could then ask users whether they feel more comfortable sharing the path.

Choose how to spend a volunteer morning. Compare collecting rubbish with counting birds and agree on a timetable.
If we start picking up rubbish first, I am afraid we will frighten the birds away.
That is a fair concern. Let's spend the first half hour quietly counting birds. We could then divide the path into sections and collect litter in pairs. Would you record the numbers while I hand out the bags? We should agree on a finishing point before we start.

Two walkers take notes by a river. Behind them, a cyclist waits beside a narrow bridge. Describe the scene and suggest how people could share the path.
描述狭窄地点带来的困难，再提出可行办法。
Two walkers have stopped to write something down near a narrow bridge. A cyclist is waiting behind them. They may not realise that they are blocking the path. A small observation area beside the bridge would allow people to watch wildlife without interrupting others.
`);

addTheme('work',1,'职场沟通',`
Thanks for coming to this short meeting. Several of you have said that our Monday planning session takes too long. We considered moving it to Friday, but the sales figures are not ready then. Instead, each team will send a brief written update before nine on Monday. Please put any decision you need from us at the very top. We will spend the first ten minutes reading the updates in silence. That may sound strange, but it means that colleagues who finish a night shift can take part without doing extra reading at home. We will try the arrangement for a month before asking everyone for comments.
Why was Friday rejected?|Sales data would be unavailable.|The office closes early.|Most staff work at home.|The manager travels then.|but 引出星期五拿不到销售数据。
What goes first in an update?|A decision required|A list of staff|Last year's figures|A personal introduction|at the very top 表示置顶。
How will the meeting begin?|With silent reading|With a vote|With a sales call|With a group photo|first ten minutes 用来安静阅读。
Who especially benefits from reading at work?|Night shift workers|New customers|Visiting managers|Job applicants|夜班人员无需回家额外准备。

Hello, I'm checking the arrangements for the training day. Has the room changed? Yes, we're now in the studio on the top floor. How many people are coming? Twenty, including two trainers. The first activity will be a short interview. Will we need laptops? No, just bring headphones for the listening activity. We'll send the notes by email on Monday, not on the day itself.
Room on the top floor|studio|地点为 studio，注意与楼层区分。
Total number attending|20|twenty 已包含两位培训师。
Opening activity|interview|first activity 对应 opening activity。
Equipment to bring|headphones|电脑不用带，需要耳机。
Notes sent on|Monday|最后说明发送日期。

A furniture company introduced a rule that every suggestion from a junior employee should receive an answer within a week. At first the number of suggestions rose sharply. Two months later, however, it fell below its original level. Managers were puzzled because they had replied to every message on time. A staff survey offered a clue. Most replies were polite, but they simply said that the idea would be considered. Employees had no way of finding out what happened next. One department began posting a monthly list of ideas, together with the name of the person responsible for each one and a short explanation of any decision. Even rejected ideas appeared on the list. Gradually, suggestions began to arrive again. Some employees even improved proposals that had been turned down after reading the reasons. The company has decided to extend the practice to its other departments.
What did the rule require?|A reply within seven days|A suggestion every week|Approval by a junior employee|A monthly staff meeting|receive an answer within a week 是核心要求。
Why were managers puzzled?|Ideas declined despite prompt replies.|Too many replies arrived late.|Employees disliked the survey.|No one used email.|让步关系在于按时回复但建议仍然减少。
What did employees want to know?|What action followed their suggestions|Who designed the survey|How salaries were calculated|When managers went home|what happened next 指后续处理。
What does “turned down” mean?|Rejected|Printed|Repeated|Accepted|前一句 rejected ideas 提供同义线索。
What lesson does the experience offer?|Clear explanations can encourage participation.|Speed is the only measure of service.|Rejected proposals should be hidden.|Only managers have useful ideas.|公开理由后员工重新参与并改进方案。

I cannot concentrate on a report when messages appear every minute. Let us agree on an hour without notifications.|Protect quiet working time|希望固定时段免受消息打扰。
I joined last week. Everyone uses short forms that mean nothing to me.|Explain workplace abbreviations|short forms 是缩写。
I rarely interrupt in a meeting, but I could send a question before it starts.|Collect questions in advance|before it starts 对应提前收集。
Meetings end with good ideas, yet nobody knows who should carry them out.|Assign responsibility for actions|who should carry them out 指分工。
Our customers live in several time zones. The same team always has to stay late.|Rotate inconvenient shifts|同一团队总加班，需轮换。
Hire an external speaker|Replace email with phone calls

Before sending a business email, decide what you want to [achieve]. A clear subject [line] helps the reader understand why the message matters. Put the main request in the first [paragraph]. If action is needed, give a [specific] date rather than saying soon. Keep the language polite, [especially] when you disagree. It is easy to [misunderstand] a joke in writing. Check whether you have included the right [attachment] before pressing send. If the matter is [urgent], a phone call may be more effective. You can then [confirm] the decision in writing so that both sides have a [copy] of the agreement.
delays heavily nervous invites broken
want to achieve 想要实现。|subject line 邮件主题行。|first paragraph 第一段。|与模糊的 soon 相对。|especially when 尤其当。|文字玩笑容易被误解。|attachment 指邮件附件。|事情紧急才需打电话。|confirm in writing 书面确认。|a copy of 一份副本。

Preferred team updates|Meetings/55/30|Email/25/30|Shared notes/20/40
The survey compares the ways employees preferred to receive team updates. Meetings led in 2022 with 55%, but their share fell to 30% in 2025. Shared notes became the most popular option, doubling from 20% to 40%. Email gained five percentage points and ended level with meetings.~This shift may reflect the difficulty of finding a convenient meeting time for everyone. Shared notes allow colleagues to catch up after a shift and check details later. However, written records alone may not resolve a disagreement. I suggest posting routine updates in a shared document while reserving a short meeting for issues that actually require a decision.

Choose between a welcome lunch and a training session for new colleagues. Agree on the schedule and divide the preparation.
I think people need to learn the job first, but an afternoon of instructions could be exhausting.
I agree that training matters, although meeting people makes it easier to ask questions. How about a short demonstration before lunch, followed by a meal with the team? I can prepare an example task. Would you invite two colleagues to join us and answer questions?

One colleague is pointing at a screen full of figures while another quietly takes notes. An online participant has raised a hand. Describe the situation and comment on effective meetings.
先描述线下和线上参与者，再谈如何保证发言机会。
The speaker is explaining some figures while a colleague writes them down. On the screen, a remote participant has a hand raised. The speaker may not have noticed. A chairperson could check online questions regularly and invite comments before moving to the next topic.
`);

addTheme('arts',2,'城市文化',`
The history museum will remain open during the building work, although visitors arriving by car should allow extra time. The main entrance is closed, and the temporary entrance faces the market rather than the car park. The photographs that normally hang on the first floor are on loan to a school. In their place, we have installed a listening station where you can hear residents describe the streets they grew up in. Most recordings last less than four minutes. If a story reminds you of an experience of your own, please speak to the volunteer beside the stairs. She will explain how to add your voice to the collection.
What is the announcement mainly about?|Changes during building work|A new car park|A school competition|A permanent closure|开头说明施工期间继续开放，后文解释变化。
What faces the temporary entrance?|The market|The school|A station|The car park|rather than 排除停车场。
Where are the photographs now?|At a school|Behind the stairs|In storage|At the market|on loan to 表示借给。
Why might visitors speak to the volunteer?|To contribute a memory|To borrow equipment|To request a refund|To hire a guide|add your voice 对应分享个人经历。

Can we book a group tour of the theatre? Certainly. We have a space on Saturday for groups of up to fifteen people. May we see the stage? Yes, and the costume room, but the workshop will be locked. Where do we meet? Beside the clock in the entrance hall. The guide will be carrying a purple folder. Could you send me the details? I'll send them by email this afternoon.
Available day|Saturday|space 在此指可预约名额。
Maximum group size|15|up to fifteen 表示人数上限。
Room closed to visitors|workshop|locked 指无法进入。
Meet beside the …|clock|大厅内的具体集合点是钟旁。
Colour of the folder|purple|文件夹为紫色。

When a town theatre offered half-price tickets to people under twenty-five, its director expected a younger audience. Sales rose, but most of the discounted tickets went to students who already attended regularly. Interviews with young people who had never been to a play suggested a different barrier. They were unsure what to wear, when to arrive and whether they would understand the story. The theatre invited three local students to make a short film showing a visit from the moment they stepped off the bus. It included a scene in which one of them asked a very ordinary question about finding a seat. The film cost less than a single newspaper advertisement. Within a month, more first-time visitors were booking tickets. The director admits that the popularity of a new comedy probably helped, too. Even so, the film is now sent to everyone making a first booking.
Who bought most discounted tickets?|Students who already went to plays|Local newspaper staff|Visitors from other towns|People over twenty-five|already attended regularly 表示常客。
What does “barrier” refer to?|Uncertainty about the visit|A gate at the entrance|A lack of buses|The cost of clothing|后文列举对着装和流程的不确定。
Why show a student asking about a seat?|To make an unfamiliar visit seem manageable|To advertise new furniture|To train theatre workers|To criticise a member of staff|普通问题让第一次去的人感到安心。
What other factor may have increased bookings?|A popular comedy|A longer bus route|A newspaper campaign|A new building|the director admits 后提供其他可能原因。
Which title best fits the passage?|Helping newcomers feel at home|Why theatre prices must rise|Making a professional feature film|A competition between local schools|主线是消除初访者的顾虑。

I enjoy listening to actors explain a character. Could they stay for questions after the show?|Arrange talks with performers|after the show 与 actors 是关键。
My English is improving, but I miss some lines when actors speak quickly.|Provide captions during plays|口语跟不上，需要文字辅助。
The last train leaves before the evening performance finishes.|Schedule more afternoon shows|交通限制要求提前演出。
My children want to know how the painted streets on stage are made.|Show how scenery is created|painted streets 属于舞台布景。
We often decide to come at the last minute, only to find empty seats that were booked but never used.|Release unused reservations|已预订但空置的座位可以重新放出。
Build a bigger ticket office|Replace actors with recordings

A local museum invited children to [design] a small exhibition about daily life. Instead of asking for expensive objects, the staff encouraged them to choose something [ordinary]. One child brought a bus ticket and another a kitchen spoon. Each object was placed beside a short [story] explaining its importance. Visitors could [listen] to the children through headphones. The project was so [popular] that the museum kept it for another month. Parents were [particularly] interested in the differences between generations. Some offered to [lend] objects from their own childhood. These will form the [basis] of a second exhibition, which is due to [open] in spring. Admission will remain [free] for everyone.
forms receives outside distance noisy
design an exhibition 策划展览。|something 后接形容词，和昂贵物品对比。|文字解释物品来历。|listen to 是固定搭配。|so popular that 很受欢迎以至于。|副词修饰 interested。|lend 指借出。|form the basis of 构成基础。|展览开放用 open。|免费入场为 free admission。

How visitors heard about an exhibition|Posters/45/20|Friends/35/40|Online/20/40
The chart compares the main sources of information about an exhibition. Posters reached 45% of visitors in 2022 but only 20% in 2025. Over the same period, online information doubled its share to 40%. Recommendations from friends rose slightly from 35% to 40%, matching online sources in the final year.~People may find it convenient to share exhibition details with friends by phone. However, the figures do not show that every visitor has access to the internet. I suggest that the museum make its online notices easy to share while keeping a few clear posters in busy public places such as stations and libraries.

Choose an activity for a visiting class. Compare a theatre tour and a museum workshop, taking cost and language into account.
Some students speak very little English, and the theatre guide talks quite fast.
That could make the tour frustrating. A museum workshop might be easier to follow because the teacher can demonstrate each step. Shall we ask whether the museum offers a group discount? If it does, I would choose the workshop and send everyone a short word list.

An older visitor is speaking into a microphone at a museum. Two teenagers are listening through headphones beside a photograph of an old street. Describe the scene and discuss local history.
联系录音、照片与青少年学习历史的方式。
An older person appears to be recording a memory of the street in the photograph. Two teenagers are listening nearby. A personal story can bring a place to life in a way that a date alone cannot. It would be useful to compare several people's memories of the same event.
`);

addTheme('data',2,'数字素养',`
Before we vote on buying a new booking system, I'd like to clear up a misunderstanding. Our report says that nine out of ten people found the current website easy to use. That sounds impressive until you consider how we collected the responses. A link to our survey appeared on the screen immediately after a successful booking. Anyone who gave up halfway never saw it. We have since placed a phone number on the very first page, inviting visitors to tell us where they get stuck. Within a week, we received forty calls about the date field alone. I am not suggesting that we throw the whole system away. Changing the way dates are entered might solve a large part of the problem at a fraction of the cost. Could we test that change before signing a contract?
Why does the speaker question the survey?|It excluded unsuccessful users.|It was written in another language.|It included too many questions.|It was conducted by a supplier.|完成预订后才出现问卷，存在样本偏差。
What changed on the first page?|A contact number was added.|A contract was published.|A vote was taken.|A payment button was removed.|phone number 是后来添加的反馈渠道。
What was a common source of difficulty?|Entering dates|Finding prices|Changing passwords|Choosing a language|forty calls about the date field 指向日期栏。
What does the speaker favour?|Trying a limited change first|Signing the contract immediately|Ignoring all user complaints|Closing the website for a year|结尾的反问提出先低成本试改。

Are the results of the online safety survey ready? Nearly. Of the three hundred replies, we kept two hundred and sixty after removing duplicates. Were the replies all from students? No, the largest group was parents. We'll present a summary on Tuesday. Will the full report appear on the website then? Not until Friday. We want a teacher to check the examples before publication. Are the comments anonymous? Yes. We replaced names with numbers and stored the original forms in a locked cabinet.
Valid replies|260|300 是原始回收数，去重后为 260。
Largest respondent group|parents|largest group 直接定位答案。
Full report available on|Friday|Tuesday 发布摘要，Friday 才是全文。
Examples reviewed by a …|teacher|a teacher to check 是被动表达的对应说法。
Names replaced by …|numbers|replaced A with B，空格要填 B。

A city introduced an app that let residents report damaged pavements. Within weeks, the wealthier western districts appeared to have considerably more problems than the eastern ones. A manager proposed moving repair crews west, but an engineer asked for an independent inspection first. Her team examined a random sample of streets on both sides of the city and found slightly more damage in the east. The explanation emerged during interviews. In the west, several neighbourhood groups had encouraged members to report even small cracks. In the east, many tenants believed that only property owners were entitled to file a report. The city kept the app but added a telephone service and began visiting streets that generated few complaints. The engineer cautioned that an increase in reports after these changes might actually be welcome. It could mean that the people previously missing from the figures had finally found a way to be heard.
What assumption underlay the manager's proposal?|More reports meant more damage.|Western repairs were cheaper.|Only owners used public paths.|Inspections were unreliable.|从投诉数直接推断损坏量，忽略了报告意愿。
How did the engineer check this assumption?|By examining randomly chosen streets|By deleting repeated complaints|By asking landlords to vote|By comparing repair costs|random sample 表示随机抽样。
What does “entitled to” mean in context?|Allowed to|Forced to|Afraid to|Paid to|居民误以为只有业主有权报告。
Why visit streets with few reports?|Silence might hide unmet needs.|Residents there requested fewer services.|Inspection costs were lower there.|The app had stopped working.|少报告不一定意味着没有损坏。
Why might more reports be welcome?|They could reflect broader participation.|They would prove that pavements were safer.|They would end the need for inspections.|They could justify closing the phone service.|末句 people previously missing 说明覆盖面扩大。

I would try the service if I could see what information it keeps about me and for how long.|Explain data retention|关注保留内容和期限。
My connection drops halfway through the form. I should not have to start from the beginning.|Save unfinished submissions|连接中断后应能续填。
I have no objection to security checks, but tiny pictures are difficult for me to identify.|Offer an audio verification option|视觉识别困难，需要其他验证方式。
When I report a problem, a number appears on screen. It would help to know when someone acts on it.|Send progress notifications|只有编号，缺少后续反馈。
The app assumes that everyone has a smartphone. My neighbour still uses a basic telephone.|Retain a non-digital channel|基础电话用户需要线下或电话渠道。
Require a higher connection speed|Publish individual users' names

An online poll can produce a large [volume] of information in a few hours. Yet the speed of collection does not [guarantee] that the results reflect public opinion. People with strong views are more [likely] to reply, while others may never see the invitation. Researchers must therefore [examine] how participants were selected. It is also important to phrase questions [carefully], since even a minor change in wording can influence the [response]. A useful report should make its limitations [clear] and explain how far the conclusions can be applied. When two surveys [differ], it is worth comparing their methods before assuming that attitudes have [changed]. Such checks help readers draw a more balanced [conclusion] from the figures.
widely access confident promises rarely
a large volume of 大量。|does not guarantee that 并不保证。|be likely to 很可能。|examine how 审视过程。|carefully 修饰措辞。|影响的是受访者的回答。|make … clear 使局限明确。|复数主语后用动词原形 differ。|have 后接过去分词，态度改变。|draw a conclusion 得出结论。

First choice for public enquiries|Phone/50/30|Website/30/55|In person/20/15
The chart illustrates a shift in the way residents preferred to contact public services. In 2022, half of respondents chose the telephone, compared with 30% who preferred a website. By 2025, websites led at 55%, while the telephone figure had fallen to 30%. In-person enquiries also lost five percentage points.~The convenience of checking information outside office hours may partly explain this change. Nevertheless, the figures describe preferences rather than the quality of the advice received. I would recommend improving the online search function while retaining a telephone service for complex cases. Asking users whether their questions were actually resolved would provide a useful additional measure.

A council can improve its website or extend its telephone hours. Negotiate a trial that serves residents with different needs.
Most questions are simple, so I would spend everything on the website and close the phone line earlier.
A better website would help many residents, but a short phone call can resolve an unusual problem quickly. Could we improve the five most frequently visited pages first and use the remaining funds for an evening phone service once a week? After a month we could compare the number of resolved enquiries.

At a service counter, one customer scans a code while another holds a paper ticket and looks for help. A member of staff is standing between them. Describe the scene and discuss choice.
区分看得见的动作和对顾客需求的推测。
One customer is using a phone to scan a code. Another is looking around with a paper ticket in hand. Perhaps the second customer is unsure where to go. An efficient digital system can be useful, but keeping a staffed counter would let people choose the method that suits them.
`);

addTheme('garden',2,'城市与自然',`
Some members have asked why we intend to leave part of the park looking rather untidy this summer. I understand the concern. Last year we received several complaints when the grass beside the tennis courts grew above ankle height. But the trial taught us something. During the weeks when that strip was left alone, our volunteers recorded twice as many kinds of insects there as on a similar strip cut every Friday. This year we will move the trial away from the courts, keep a short border along the footpath and put up signs explaining what we are doing. The signs are important. When visitors were told that a patch had been left deliberately, they were far less likely to describe it as neglected. We would welcome help counting insects, particularly from anyone willing to return to the same spot throughout the summer.
Why did some visitors complain last year?|The grass looked too long.|The courts were closed.|Signs blocked the path.|There were too few volunteers.|抱怨发生在草长过脚踝时。
What did the volunteers compare?|Insect diversity under different cutting schedules|The number of visitors on two paths|The cost of two kinds of grass|The size of several tennis courts|kinds of insects 强调种类，区别于总数量。
Why will signs be installed?|To explain that the appearance is intentional|To prevent all access to the park|To advertise tennis lessons|To show the price of equipment|deliberately 表示管理者有意保留草地。
Which volunteer would be particularly useful?|Someone available for repeated observations|A designer visiting once|A professional tennis player|Someone who can sell tickets|return to the same spot 强调持续观察。

Could you remind me how the roof garden trial works? We've invited twelve buildings, but only nine have agreed so far. Each team will record the temperature at noon, using a sensor supplied by the university. Are readings taken every day? On weekdays only. Please send us the weekly average by Monday morning. When will we hear the results? We had planned a meeting in August, but we now need an extra month, so the meeting will be in September. The final report will include photographs taken from the street.
Buildings currently taking part|9|twelve 是邀请数，nine 是已同意数。
Readings taken at …|noon|at noon 是测量时刻。
Instrument supplied by the university|sensor|using a sensor 交代仪器。
Send the weekly …|average|汇总发送每周平均值。
Revised meeting month|September|August 是原计划，推迟一个月到九月。

A developer promised to replace every mature tree removed from a street with two young ones. By the end of the project, the number of trees had almost doubled, yet residents waiting for buses reported that the street felt hotter. To investigate, a geography class photographed the pavement at noon on several clear days. The students compared their pictures with older photographs taken at the same time of year. They found that the proportion of pavement in shade had fallen sharply. Young trees, although numerous, had narrow crowns that cast little shade. The developer argued that the situation would improve as the trees grew. The students agreed, but pointed out that survival was not guaranteed. They proposed that future contracts specify the amount of shade to be provided after five years, with an earlier inspection to check that the trees were healthy. The council adopted the inspection requirement while postponing a decision on shade targets until it could agree on a reliable way to measure them.
What prompted the investigation?|A contrast between tree numbers and people's experience|A sudden decline in bus use|A dispute over photography lessons|A shortage of land for building|树多了，等车的人却觉得更热。
Why were photographs from the same season useful?|They made the comparison fairer.|They showed the age of residents.|They guaranteed identical weather.|They identified every tree species.|季节会影响枝叶，控制季节有利于比较。
What are “crowns” in this passage?|The upper branches and leaves|The roots below the pavement|Painted street signs|Metal tree supports|cast little shade 暗示是形成树荫的树冠。
On what did the students and developer agree?|Shade could increase as trees grew.|Every young tree would survive.|The contract had been broken.|Inspections were unnecessary.|students agreed 指向树木生长会改善状况。
What was the council's response?|It accepted one proposal and delayed another.|It rejected both suggestions.|It immediately imposed a shade target.|It asked residents to plant more trees.|adopted 与 postponing 分别说明两项决定。

We have planted enough young trees for now. Without regular watering through the first summer, many will die.|Prioritise care after planting|强调栽种后的养护。
The hottest part of my walk is the stretch where I wait for the bus. That is where shade matters most.|Focus on places where people wait|候车地点是优先区域。
The figures cover the whole city. I want to see whether each neighbourhood benefits equally.|Break down results by district|想知道各片区是否均衡受益。
A single disease could wipe out the entire avenue because every tree is of the same kind.|Plant a wider variety of species|单一树种带来共同风险。
There is room for more trees, provided their roots do not lift the paving stones again.|Protect the pavement from root damage|provided 引出保护路面的条件。
Replace all mature trees immediately|Measure only the number of trees

A successful planting scheme depends on more than the number of trees that [appear] in a photograph. Before choosing a species, planners need to [assess] local conditions, including the amount of water [available] during summer. A variety that grows [rapidly] may provide shade sooner, but its roots could also cause [damage] to nearby paths. The long-term cost of [maintenance] should be included in the original budget. In some districts, residents have agreed to [report] signs of disease. Their observations allow staff to respond at an [early] stage, when treatment is most likely to [succeed]. After several years, a second survey can reveal whether the benefits have been distributed [fairly] across the city.
severe removal rarely complaints wider
关系从句的主语是复数 trees。|assess conditions 评估条件。|available 后置修饰水资源。|副词修饰 grows，呼应 sooner。|cause damage to 对某物造成损坏。|maintenance 指后期维护。|report signs of disease 报告病害迹象。|at an early stage 在初期。|be likely to succeed 可能成功。|fairly 表示公平地分配。

Top priority for park spending|Trees/25/50|Sports/40/30|Events/35/20
The chart shows a marked change in residents' priorities for park spending. In 2022, sports facilities attracted the largest share of support at 40%, while trees ranked last at 25%. Three years later, half of respondents put trees first. Support for sports fell to 30%, and events lost fifteen percentage points.~Hotter summers might have made shade more important to park users. Yet these responses do not establish which areas lack trees or how much planting would cost. Before moving funds, the council should map existing shade and consult people who use the sports facilities. Planting near playing fields could serve both groups without removing popular activities.

A park has a limited budget. Discuss planting trees, putting up shade shelters and keeping space for sport. Agree on a first step.
Trees would be attractive in the long run, but children need somewhere cool this summer.
I share your concern about the immediate need. A small shelter near the playground could provide shade while the trees grow. We could plant along the edge of the field so the centre remains available for games. Shall we price one shelter and ask the gardening club about suitable trees?

At midday, people are crowded under one tree at a bus stop. A row of young trees stands across an empty square. Describe the contrast and propose an improvement.
先比较人群分布与树荫位置，再区分短期和长期方案。
Several people have gathered in the limited shade beside a bus stop. Across the square there are many young trees, yet nobody is sitting there. The trees may be too small to offer much protection. A temporary shelter would provide immediate relief while the council considers where additional planting could make the greatest difference.
`);
