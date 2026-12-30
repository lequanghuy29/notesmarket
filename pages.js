const paths = {
  home:'/', library:'/kho-tai-lieu', market:'/mua-ban-tai-lieu', qa:'/hoi-dap', quiz:'/thi-thu',
  courses:'/khoa-hoc', community:'/cong-dong', ai:'/hoi-ai', search:'/tim-kiem'
};
const ieltsCoursePath = '/khoa-hoc/ielts-foundation';
const pageBanners = {
  home:'hero', library:'banner-library', market:'banner-market', qa:'banner-qa',
  quiz:'banner-quiz', courses:'banner-courses', community:'banner-community', ai:'ai-art'
};
const railImages = {qa:'chat-art', community:'chat-art', ai:'ai-art', market:'study', library:'study', courses:'study', quiz:'study'};
const routeForPath = (pathname) => {
  const clean = pathname.replace(/\/$/, '') || '/';
  if (clean === ieltsCoursePath) return 'courses';
  return Object.keys(paths).find((key) => paths[key] === clean) || 'home';
};
function migrateLegacyRoute() {
  if (location.pathname !== '/' || !location.hash) return false;
  const [key, query] = location.hash.slice(1).split('?');
  if (!Object.hasOwn(paths, key)) return false;
  history.replaceState(history.state,'',paths[key]+(query?'?'+query:''));
  return true;
}
function updateInternalLinks(parent) {
  parent.querySelectorAll('a[href^="#"]').forEach((link) => {
    const key = link.getAttribute('href').slice(1);
    if (Object.hasOwn(paths,key)) link.href = paths[key];
  });
}

const subjects = ['Tất cả', 'IELTS', 'Toán học', 'Ngoại ngữ', 'Kinh tế', 'Marketing', 'Khoa học', 'Khác'];
const librarySamples = [
  ['writing-outline','IELTS Writing Task 2 – Bài mẫu','IELTS','cover-writing','PDF','Viết một câu nêu quan điểm rồi thêm hai luận điểm để phát triển thành hai đoạn thân bài.'],
  ['strategy','Digital Marketing Strategy','Marketing','cover-marketing','DOCX','Xác định khách hàng, chọn mục tiêu đo được và so sánh hiệu quả theo từng kênh.'],
  ['algebra','Bài giảng Toán nâng cao','Toán học','cover-math','PPTX','Dùng phép biến đổi tương đương để giải phương trình. Sau khi tìm nghiệm, thế lại vào đề.'],
  ['formula','Bảng công thức Toán 12','Toán học','cover-economics','XLSX','Đạo hàm của xⁿ là n·xⁿ⁻¹. Với hàm hợp, đạo hàm lớp ngoài rồi nhân đạo hàm lớp trong.'],
  ['grammar','Grammar Essentials – English','Ngoại ngữ','cover-grammar','PDF','Dùng hiện tại đơn cho thói quen và sự thật. Dùng hiện tại tiếp diễn cho việc đang diễn ra.'],
  ['vocabulary','Từ vựng IELTS theo chủ đề','IELTS','cover-english','DOCX','Chủ đề giáo dục: curriculum (chương trình học), assessment (đánh giá), literacy (năng lực đọc viết).'],
  ['listening','Bài tập Listening IELTS','IELTS','cover-desk','PPTX','Trước khi nghe, đoán loại từ cần điền và kiểm tra giới hạn số từ trong đề.'],
  ['structures','Danh sách cấu trúc ngữ pháp','Ngoại ngữ','cover-chemistry','XLSX','Dùng although để nối hai mệnh đề tương phản. Ví dụ: Although it rained, we finished the lesson.']
].map(([id,title,subject,art,format,body]) => ({id,title,subject,art,format,body,price:0,desc:'Bản đọc mẫu · '+subject}));
const marketSamples = [
  ['prep','Sổ tay luyện đề IELTS','IELTS','cover-english','Minh Anh',120000],
  ['math-thpt','Tổng hợp công thức Toán THPT','Toán học','cover-math','Gia Hân',50000],
  ['english-grammar','Ngữ pháp tiếng Anh từ cơ bản','Ngoại ngữ','cover-grammar','Tuấn Kiệt',80000],
  ['marketing-kit','Tài liệu Digital Marketing tổng hợp','Marketing','cover-marketing','Phương Vy',150000],
  ['micro','Bài giảng Kinh tế vi mô','Kinh tế','cover-economics','Huy Hoàng',70000],
  ['chem','Tài liệu Hóa học lớp 12','Khoa học','cover-chemistry','Bảo Ngọc',60000],
  ['slide','Slide Marketing căn bản','Marketing','cover-desk','Quỳnh Trâm',40000],
  ['writing-kit','Bộ bài luyện IELTS Writing','IELTS','cover-writing','Đức Anh',90000]
].map(([id,title,subject,art,seller,price]) => ({id,title,subject,art,seller,price,desc:'Tài liệu mẫu · '+subject,body:'Liên hệ người đăng trong phần trò chuyện để thử luồng nhắn tin.'}));
let publicCatalog;
const libraryDocuments = () => (publicCatalog?.resources ?? [...librarySamples,...docs.filter((item)=>!item.price)])
  .filter((doc)=>!schoolLevelTopic(doc.title,doc.content?.en?.title));
const allDocuments = () => [...libraryDocuments(),...boardListings()];
const documentGroup = (item) => item.subject === 'Tiếng Anh' ? 'Ngoại ngữ' : subjects.includes(item.subject) || item.subject==='Kỹ năng học tập' ? item.subject : 'Khác';

const starterPosts = [
  {id:'reading-post',name:'HọcBetter',category:'Hỏi đáp',title:'Cách làm bài IELTS Reading dạng True / False / Not Given?',body:'Mình hay phân vân giữa False và Not Given. Các bạn phân biệt hai trường hợp này như thế nào?',tags:['IELTS','Reading']},
  {id:'listening-post',name:'Tú thích học',category:'Chia sẻ tài liệu',title:'Mình chia sẻ bài mẫu IELTS Listening',body:'Mình tổng hợp một cách đọc đề và ghi lại các lỗi thường gặp khi luyện nghe.',tags:['IELTS','Listening'],art:'cover-english',document:'listening'},
  {id:'grammar-post',name:'Minh Anh',category:'Hỏi đáp',title:'Dùng reported speech cho câu hỏi thế nào?',body:'Mình muốn hỏi cách chuyển câu hỏi trực tiếp thành câu gián tiếp.',tags:['Grammar','Tiếng Anh']},
  {id:'speaking-post',name:'Tuấn',category:'Chia sẻ tài liệu',title:'Gợi ý luyện IELTS Speaking tại nhà',body:'Mình dùng đề Part 1 để thu âm và nghe lại. Cách này giúp phát hiện câu trả lời thiếu ví dụ.',tags:['IELTS','Speaking'],art:'microphone'},
  {id:'math-post',name:'Minh Anh',category:'Tài liệu cần tìm',title:'Cần tìm bảng tổng hợp công thức Toán 12',body:'Mình đang tìm tài liệu có ví dụ về đạo hàm và cực trị để luyện trước kỳ thi.',tags:['Toán học','Ôn thi THPT'],art:'notebook'},
  {id:'routine-post',name:'Hana',category:'Kinh nghiệm học',title:'Kinh nghiệm tự học IELTS theo tuần',body:'Mỗi tuần mình chọn một kỹ năng, đặt mục tiêu cụ thể và ghi lỗi sau từng bài luyện.',tags:['Kinh nghiệm học','IELTS'],art:'cover-desk'},
  {id:'course-review',name:'Quỳnh',category:'Review khóa học',title:'Mình bắt đầu học IELTS Foundation thế nào?',body:'Mình đọc phần cấu trúc bài thi, làm thử một bài rồi chọn kỹ năng cần ôn trước.',tags:['IELTS','Khóa học'],art:'london'}
];
const postFilters = ['Tất cả','Hỏi đáp','Chia sẻ tài liệu','Tài liệu cần tìm','Kinh nghiệm học','Review khóa học'];
const miniConversations = [
  ['Minh Anh','Bạn có thể gửi thông tin tài liệu bạn cần xem nhé.'], ['Phương Vy','Mình có thể giải đáp về nội dung tài liệu mẫu.'],
  ['Tuấn Kiệt','Bạn muốn xem chủ đề ngữ pháp nào?'], ['Quỳnh Trâm','Cảm ơn bạn đã quan tâm đến tài liệu!']
];
const pageState = {library:'Tất cả', market:'Tất cả', qa:'Tất cả', community:'Tất cả', sort:'default', list:false, lesson:0, courseTab:'lecture', allLessons:false, thread:null};
const makeId = () => typeof crypto.randomUUID === 'function' ? crypto.randomUUID() : String(Date.now())+'-'+Math.random().toString(36).slice(2);
const banner = (title, intro, art, extra = '') => `
  <section class="reference-banner">
    <img src="${image(art)}" alt="" fetchpriority="high">
    <div class="banner-inner"><h1>${t(title)}</h1><p>${t(intro)}</p>${extra}</div>
  </section>`;
const badgeRow = (items) => `<div class="banner-badges">${items.map(([symbol, label]) => `<span>${icon(symbol)}${t(label)}</span>`).join('')}</div>`;
const featureButton = (label, action, style = 'primary') => `<button class="${style}" data-feature="${action}">${t(label)}</button>`;
const sideCard = (title, art, content, style = '') => `<section class="panel side-card ${style}">${art ? `<img src="${image(art)}" alt="" loading="lazy">` : ''}<div class="side-copy"><h2>${t(title)}</h2>${content}</div></section>`;
const split = (main, aside) => `<div class="reference-split"><div class="reference-main">${main}</div><aside class="reference-aside">${aside}</aside></div>`;
const chips = (items, active, attribute) => `<div class="chips">${items.map((value) => `<button class="chip ${active===value?'chosen':''}" data-${attribute}="${esc(value)}" aria-pressed="${active===value}">${esc(t(value))}</button>`).join('')}</div>`;
const statusText = (text) => `<p class="side-description">${t(text)}</p>`;
const avatar = (name) => `<span class="reference-avatar" aria-hidden="true">${esc(name.charAt(0))}</span>`;
function catalogCards(items, selling) {
  if (!items.length) return `<div class="panel empty">${t('Chưa có tài liệu trong danh mục này.')}</div>`;
  return `<div class="catalog-grid ${!selling && pageState.list?'list-mode':''}">${items.map((item) => `
    <article class="catalog-card">
      <button class="catalog-cover" data-doc="${item.id}" aria-label="${esc(t('Xem {title}',{title:documentTitle(item)}))}">
        <img src="${image(item.art)}" alt="" loading="lazy"><span class="cover-tag" data-format="${item.format || ''}">${esc(selling ? t(documentGroup(item)) : item.format || 'TXT')}</span>
      </button>
      <button class="bookmark" data-save="${item.id}" aria-label="${esc(t('Lưu {title}',{title:documentTitle(item)}))}" aria-pressed="${saved.has(item.id)}">${icon('save')}</button>
      <div class="catalog-info"><button class="heading-button" data-doc="${item.id}"><h3>${esc(documentTitle(item))}</h3></button>
        ${selling ? `<p class="seller">${avatar(item.seller || 'StudyHub Pororo')}${esc(sellerName(item.seller || 'StudyHub Pororo'))}</p><div class="catalog-bottom"><strong>${money(item.price)}</strong><button class="primary" data-message="${item.id}">${icon('chat')} ${t('Nhắn tin')}</button></div>` :
          `<p class="catalog-subject">${esc(t(documentGroup(item)))} · ${t(item.content?'Tài liệu học tập':'Bản đọc mẫu')}</p><button class="subtle preview-button" data-doc="${item.id}">${icon('book')} ${t(item.content?'Xem tài liệu':'Xem bài mẫu')}</button>`}
      </div>
    </article>`).join('')}</div>`;
}
function libraryPage() {
  const items = libraryDocuments();
  const groups = ['Tất cả',...new Set(items.map(documentGroup))];
  const selected = groups.includes(pageState.library) ? pageState.library : 'Tất cả';
  return banner('Tài liệu','Bài đọc, mẫu báo cáo và tài liệu ôn tập cho các môn ở đại học.', pageBanners.library) +
    `<div class="page-toolbar">${chips(groups,selected,'catalog')}<div class="view-buttons"><button class="primary" data-feature="grid" aria-label="${t('Dạng lưới')}" aria-pressed="${!pageState.list}">▦</button><button class="secondary" data-feature="list" aria-label="${t('Dạng danh sách')}" aria-pressed="${pageState.list}">☰</button></div></div>
    ${catalogCards(items.filter((item)=>selected==='Tất cả'||documentGroup(item)===selected),false)}`;
}
function marketPage() {
  const items = boardListings();
  const filtered = items.filter((item) => pageState.market==='Tất cả' || documentGroup(item)===pageState.market);
  if (pageState.sort !== 'default') filtered.sort((a,b) => pageState.sort==='low' ? a.price-b.price : b.price-a.price);
  return split(banner('Mua bán tài liệu','Tìm giáo trình, ghi chú học phần và học liệu đại học do sinh viên chia sẻ.', pageBanners.market,
      badgeRow([['book','Nhiều chủ đề'],['chat','Trao đổi trực tiếp']])+featureButton('Đăng bán tài liệu +','sell'))+
    `<div class="page-toolbar">${chips(subjects,pageState.market,'catalog')}${publicBoard?boardSubmissionButton():''}<select id="market-sort" aria-label="${t('Sắp xếp tài liệu')}"><option value="default">${t('Đề xuất')}</option><option value="low" ${pageState.sort==='low'?'selected':''}>${t('Giá thấp đến cao')}</option><option value="high" ${pageState.sort==='high'?'selected':''}>${t('Giá cao đến thấp')}</option></select></div>${catalogCards(filtered,true)}`,
    sideCard('Trò chuyện','',`<div class="side-label">${t(sellerInbox.length?'Tin nhắn':'Tin nhắn · Bản mẫu')}</div><div class="inbox-list">${marketInbox() || miniConversations.map(([name,text],index)=>`<button data-inbox="${index}">${avatar(name)}<span><strong>${name}</strong><small>${t(text)}</small></span></button>`).join('')}</div><img class="inbox-art" src="${image('chat-art')}" alt="" loading="lazy">${statusText('Chọn người bán để thử gửi tin nhắn trên trình duyệt này.')}`,'inbox-panel'));
}
const localPosts = () => read('nm-posts');
function allPosts(community) {
  const mine = localPosts().filter((post)=>(community || post.category!=='Review khóa học') && !schoolLevelTopic(post.title,...(post.tags??[])));
  const old = questions.filter((question)=>question.id.startsWith('local-') && !schoolLevelTopic(question.title)).map((question) => ({
    id:question.id,name:'Bạn',category:'Hỏi đáp',title:question.title,body:question.answer,tags:['Hỏi đáp']
  }));
  if (publicBoard) return [...mine,...old,...boardPosts(community)];
  const order = community ? [3,4,5,6,0,1,2] : [0,1,2,4,5,3];
  return [...mine,...old,...order.map((index)=>starterPosts[index]).filter((post)=>!schoolLevelTopic(post.title,...post.tags))];
}
function searchablePosts() {
  const posts=new Map();
  for (const post of [...allPosts(true),...allPosts(false)]) posts.set(post.id,post);
  return [...posts.values()];
}
function discussionPage(community) {
  const key=community?'community':'qa';
  const items=allPosts(community);
  const selection=items.filter((post) => pageState[key]==='Tất cả' || pageState[key]===post.category);
  if (pageState[key+'Sort']==='discussed') selection.sort((a,b) => read('nm-replies-'+b.id).length-read('nm-replies-'+a.id).length);
  const lead = community
    ? banner('Cộng đồng sinh viên','Chia sẻ tài liệu, kinh nghiệm làm đồ án và cách học ở đại học.', pageBanners.community,
      badgeRow([['people','Thảo luận theo chủ đề'],['chat','Chia sẻ kinh nghiệm']]))
    : banner('Hỏi đáp cùng cộng đồng','Trao đổi về bài tập học phần, báo cáo và đồ án đại học.', pageBanners.qa,
      `<div class="actions">${featureButton('Đặt câu hỏi ngay →','ask-post')}${featureButton('Chia sẻ một tài liệu','share-post','secondary')}</div>`);
  const feed = `<div class="page-toolbar">${chips(community?postFilters:postFilters.slice(0,-1),pageState[key],'post-filter')}
    ${publicBoard?boardSubmissionButton():''}${community?featureButton('Đăng bài mới +','new-post'):`<select id="discussion-sort" aria-label="${t('Sắp xếp thảo luận')}"><option value="recent">${t('Mới nhất')}</option><option value="discussed" ${pageState[key+'Sort']==='discussed'?'selected':''}>${t('Nhiều trả lời')}</option></select>`}</div>
    <div class="post-feed">${selection.length?selection.map((post) => postCard(post,community)).join(''):`<div class="panel empty">${t('Chưa có bài trong chủ đề này.')}</div>`}</div>`;
  const topics = sideCard('Chủ đề đang thảo luận','',`<ol class="topic-list">${items.slice(0,5).map((post)=>`<li><button data-post="${post.id}">${esc(postTitle(post))}</button></li>`).join('')}</ol>`);
  const prompt = community ? sideCard('Tham gia cộng đồng','chat-art',statusText('Chia sẻ câu hỏi hoặc mẹo học của bạn.')+featureButton('Đăng bài ngay →','new-post'),'side-purple') :
    sideCard('Trợ lý học tập','ai-art',statusText('Thử các gợi ý học tập có sẵn trong Pororo.')+`<a class="primary" href="${paths.ai}">${t('Mở Hỏi AI →')}</a>`,'side-purple');
  return community ? lead+split(feed,topics+prompt) : split(lead+feed,topics+prompt);
}
const sellerName = (name) => name==='Bạn' ? t(name) : name;
const postTitle = (post) => post.board ? boardText(post.board.content,'title') : starterPosts.includes(post) ? t(post.title) : post.title;
const postBody = (post) => post.board ? boardText(post.board.content,'body') : starterPosts.includes(post) || post.id.startsWith('local-') ? t(post.body) : post.body;
function postCard(post, community) {
  const likes=read('nm-likes');
  const replies=read('nm-replies-'+post.id).length+boardReplies(post.id).length;
  return `<article class="panel post-card">${avatar(post.name)}<div class="post-main">
    <div class="post-author"><strong>${esc(sellerName(post.name))}</strong><span>${esc(t(post.category))}${post.board?.pinned?' · '+t('Đã ghim'):''}${post.board?.answered?' · '+t('Đã giải đáp'):''}</span></div>
    <div class="post-content">${post.art?`<img src="${image(post.art)}" alt="" loading="lazy">`:''}<div><h3>${esc(postTitle(post))}</h3><p>${esc(postBody(post))}</p><div class="post-tags">${post.tags.map((tag)=>`<span>${esc(t(tag))}</span>`).join('')}</div></div></div>
    <div class="post-actions"><button class="plain-button" data-like="${post.id}" aria-pressed="${likes.includes(post.id)}">${likes.includes(post.id)?'♥':'♡'} ${t('Thích')}</button><button class="plain-button" data-post="${post.id}">${icon('chat')} ${t(replies===1 && siteLanguage.get()==='en'?'{count} phản hồi':'{count} trả lời',{count:replies})}</button>
      ${post.document?`<button class="subtle" data-doc="${post.document}">${t('Xem tài liệu')}</button>`:`<button class="subtle" data-post="${post.id}">${t(community?'Xem chi tiết':'Trả lời')} →</button>`}</div>
  </div></article>`;
}

const courseLessons = [
  ['Giới thiệu về IELTS','12 phút','IELTS có bốn kỹ năng: Listening, Reading, Writing và Speaking. Hãy bắt đầu bằng việc chọn Academic hay General Training, làm một đề chẩn đoán và ghi lại kỹ năng cần cải thiện.'],
  ['Listening Part 1 – Cơ bản','20 phút','Đọc yêu cầu số từ trước, đoán loại từ cần điền và chú ý cách đánh vần tên riêng.'],
  ['Reading Skills','18 phút','Đọc lướt để hiểu ý chính. Khi tìm chi tiết, dò từ đồng nghĩa trong câu hỏi và đoạn văn.'],
  ['Writing Task 1','20 phút','Nêu xu hướng chính trước khi mô tả số liệu. Dùng các mốc rõ ràng để so sánh.'],
  ['Speaking Part 1','15 phút','Trả lời trực tiếp, sau đó thêm một lý do hoặc ví dụ ngắn.'],
  ['Listening Part 2','18 phút','Với đề dạng bản đồ, tìm điểm xuất phát và các hướng trước khi nghe.'],
  ['True, False, Not Given','18 phút','So sánh thông tin được nêu với câu hỏi. Chọn Not Given khi đoạn văn thiếu bằng chứng để kết luận.'],
  ['Writing Task 2','22 phút','Lập dàn ý với quan điểm và hai luận điểm. Mỗi thân bài cần có ví dụ hỗ trợ.'],
  ['Speaking Part 2','15 phút','Dùng một phút chuẩn bị để ghi từ khóa theo trình tự kể chuyện.'],
  ['Ôn tập từ vựng','15 phút','Học từ trong câu hoàn chỉnh và luyện lại theo chủ đề.'],
  ['Thi thử theo thời gian','20 phút','Đặt thời gian làm bài và đánh dấu những câu cần quay lại.'],
  ['Lập kế hoạch ôn tập','12 phút','Chọn một mục tiêu cho mỗi tuần và theo dõi các lỗi lặp lại.']
];
function courseDiscussion() {
  return statusText('Trao đổi về bài tập học phần, báo cáo và đồ án đại học.')+
    `<a class="secondary" href="${paths.community}">${t('Vào cộng đồng')}</a>`;
}
function coursePage() {
  const done=read('nm-course-done');
  const percent=Math.round(done.length/courseLessons.length*100);
  const lesson=courseLessons[pageState.lesson];
  const tabs=[['lecture','Bài giảng'],['materials','Tài liệu đính kèm'],['discussion','Thảo luận']];
  const details = pageState.courseTab==='discussion' ? courseDiscussion() : pageState.courseTab==='materials'
    ? `<button class="subtle" data-doc="writing-outline">${t('IELTS Writing – Bài mẫu →')}</button>`
    : `<h3>${esc(t(lesson[0]))}</h3><p>${esc(t(lesson[2]))}</p>${featureButton(done.includes(pageState.lesson)?'✓ Đã hoàn thành':'Đánh dấu hoàn thành','complete-lesson','subtle')}`;
  return banner('IELTS Foundation','Bắt đầu hành trình IELTS với bài học nền tảng cho cả bốn kỹ năng.', pageBanners.courses,
    badgeRow([['quiz','Trình độ cơ bản'],['play','12 bài học']])+featureButton('Bắt đầu học →','open-lesson'))+
    `<div class="course-layout"><aside class="panel course-list"><h2>${t('Nội dung khóa học')}</h2>${courseLessons.slice(0,pageState.allLessons?12:5).map(([title,time],index)=>`
      <button class="lesson-button ${pageState.lesson===index?'chosen':''}" data-lesson="${index}" aria-pressed="${pageState.lesson===index}">${icon('play')}<span>${t('Bài {number}: {title}',{number:index+1,title:t(title)})}</span><small>${done.includes(index)?'✓':t('{count} phút',{count:parseInt(time,10)})}</small></button>`).join('')}
      ${featureButton(pageState.allLessons?'Thu gọn':'Xem thêm 7 bài học ↓','toggle-lessons','subtle')}</aside>
    <div class="course-center"><div class="lesson-preview"><img src="${image('london')}" alt="${t('Minh họa London và tháp Big Ben')}">
      <div><span>IELTS Foundation</span><h2>${esc(t(lesson[0]))}</h2>${featureButton('▶ Mở bài giảng','open-lesson')}</div></div>
      <section class="panel lesson-notes"><div class="tabs">${tabs.map(([key,label])=>`<button class="${pageState.courseTab===key?'active':''}" data-course-tab="${key}" aria-pressed="${pageState.courseTab===key}">${t(label)}</button>`).join('')}</div>${details}</section></div>
    <aside class="reference-aside">${sideCard('Tiến độ học tập','',`<div class="course-progress"><div class="progress-ring" style="--progress:${percent}%"><strong>${percent}%</strong></div><p><strong>${done.length} / ${courseLessons.length}</strong><br>${t('bài đã hoàn thành')}</p></div>${featureButton('Tiếp tục học →','resume-lesson')}`)}
    ${sideCard('Thông tin khóa học','', `<ul class="check-list"><li>${t('Trình độ cơ bản')}</li><li>${t('Danh mục IELTS, Ngoại ngữ')}</li><li>${t('Bài giảng dạng đọc')}</li></ul>`)}
    ${sideCard('Tài liệu liên quan','', `<button class="subtle" data-doc="writing-outline">${t('Mở IELTS Writing →')}</button>`)}</aside></div>`;
}

const readingText = 'Renewable energy comes from sources that are naturally replenished, such as sunlight and wind. By using these sources, electricity producers can reduce emissions from burning fossil fuels. Renewable sources also make it possible to generate electricity in remote regions.';
const readingQuiz = [
  {prompt:'What is the main idea of the passage?',options:['The benefits of renewable energy','The history of solar power','The cost of green energy','The causes of climate change'],correct:0,why:'The passage describes advantages of renewable energy, including fewer emissions.'},
  {prompt:'Which source is mentioned?',options:['Coal','Natural gas','Sunlight','Petrol'],correct:2,why:'The first sentence lists sunlight and wind.'},
  {prompt:'Where can renewables make electricity possible?',options:['Only in cities','In remote regions','Only at night','Only at sea'],correct:1,why:'The final sentence refers to remote regions.'}
];
const practice = {subject:'Tổng hợp', skill:'Reading', level:'Cơ bản', examId:'student-study-practice', minutes:15, questions:[], answers:[], index:0, remaining:0, expires:0, phase:'ready', timer:null};
function quizPage() {
  const inProgress=['running','paused','grading','grade-error'].includes(practice.phase);
  const managed=Boolean(learningContent);
  return banner('Ôn tập','Luyện theo chủ đề, xem điểm và đọc lời giải sau khi nộp bài.', pageBanners.quiz)+
    `<div class="quiz-layout">
      <section class="panel quiz-settings"><fieldset ${inProgress?'disabled':''}><h2>${t('Tùy chỉnh bài thi')}</h2>
      <h3>${t('Chọn môn học')}</h3>${chips(['IELTS','Toán học','Tổng hợp'],practice.subject,'quiz-subject')}
      ${!managed && practice.subject==='IELTS'?`<h3>${t('Kỹ năng')}</h3><span class="chip chosen">Reading</span>`:''}
      <h3>${t('Chọn độ khó')}</h3>${chips(['Cơ bản','Trung bình','Nâng cao'],practice.level,'quiz-level')}
      ${managed?examSettings():`<label for="quiz-minutes">${t('Thời gian làm bài')}</label><select id="quiz-minutes">${[5,15,30,45,60].map((m)=>`<option value="${m}" ${m===practice.minutes?'selected':''}>${t('{count} phút',{count:m})}</option>`).join('')}</select>`}
      ${!managed || selectedExam()?featureButton('▶ Bắt đầu làm bài','start-test'):''}</fieldset></section>
      <section class="panel quiz-work" id="quiz-work">${quizWorkspace()}</section></div>
    <div class="quiz-layout">${sideCard('Kết quả gần đây','',recentQuizResults())}
    ${sideCard('Học cùng Pororo','ai-art',statusText('Thử hỏi về cách ôn thi hoặc tìm tài liệu phù hợp.')+
      `<a class="secondary" href="${paths.ai}">${t('Mở Hỏi AI →')}</a>`,'side-purple')}</div>`;
}
function recentQuizResults() {
  const history=read('nm-quiz-results');
  return history.length ? `<ul class="recent-results">${history.slice(0,5).map((item)=>`<li><span>${esc(t(item.subject))} · ${esc(t(item.level))}</span><strong>${t('{score}/{total} câu đúng',item)}</strong></li>`).join('')}</ul>` : statusText('Kết quả bài làm sẽ xuất hiện ở đây.');
}
function quizWorkspace() {
  if (practice.phase==='grading') return statusText('Đang chấm bài…');
  if (practice.phase==='grade-error') return statusText('Chưa chấm được bài. Câu trả lời của bạn vẫn còn.')+
    featureButton('Thử chấm lại','retry-grade');
  if (practice.phase==='done') {
    return `<h2>${t('Kết quả thi thử')}</h2><p class="score">${t('{score}/{total} câu đúng',{score:practice.score,total:practice.questions.length})}</p>
      <ol class="quiz-review">${practice.questions.map((q,index)=>{
        const review=practice.review[index];
        return `<li><strong>${esc(localized(q.prompt))}</strong><p>${t(practice.answers[index]===review.correct?'✓ Đúng':practice.answers[index]===undefined?'Chưa trả lời':'Trả lời sai')} · ${esc(localized(q.options[review.correct]))}</p><p>${esc(localized(review.why))}</p></li>`;
      }).join('')}</ol>`;
  }
  const active=practice.phase!=='ready';
  const exam=active?practice.runExam:selectedExam();
  const questions=active?practice.questions:exam?.content.items ?? (learningContent?[]:practiceBank(practice.subject,practice.level));
  if (!questions.length) return statusText('Chưa có đề thi phù hợp.');
  const index=active?practice.index:0;
  const item=questions[index];
  const passage=exam?localized(exam.content.passage):((active?practice.runSubject:practice.subject)==='IELTS'?readingText:'');
  return `<div class="quiz-status"><span class="tag">${t(active?'Đang làm bài':'Xem trước đề')}</span>${active?`<span id="quiz-clock">${clockText()}</span>${featureButton(practice.phase==='paused'?'Tiếp tục':'Tạm dừng','pause-test','secondary')}`:''}</div>
  <div class="quiz-question-layout ${passage?'':'single-question'}">${passage?`<div class="quiz-passage"><h3>${t('Đoạn đọc')}</h3><p class="resource-reading">${esc(passage)}</p></div>`:''}
    <div class="quiz-question"><small>${t('Câu {number} / {total}',{number:index+1,total:questions.length})}</small><h3>${esc(localized(item.prompt))}</h3>
    ${item.options.map((option,answer)=>`<label><input type="radio" name="quiz-choice" value="${answer}" ${active && practice.answers[index]===answer?'checked':''} ${practice.phase==='running'?'':'disabled'}> ${esc(localized(option))}</label>`).join('')}</div></div>
  ${active?`<div class="quiz-nav"><button class="secondary" data-feature="previous-question" ${index===0||practice.phase!=='running'?'disabled':''}>${t('← Câu trước')}</button><button class="primary" data-feature="next-question" ${practice.phase!=='running'?'disabled':''}>${t(index===questions.length-1?'Nộp bài':'Câu tiếp theo →')}</button></div>`:''}`;
}
function practiceBank(subject,level) {
  if (subject==='IELTS') {
    const deeper={prompt:'In the passage, what does “replenished” mean?',options:['Replaced naturally','Imported from abroad','Burned for fuel','Measured precisely'],correct:0,why:'Examples such as wind and sunlight show that the sources naturally renew.'};
    return level==='Nâng cao'?[...readingQuiz,deeper]:level==='Cơ bản'?readingQuiz.slice(0,2):readingQuiz;
  }
  const extra={prompt:'Biết f′(x) = 3x² − 12. Hàm số nghịch biến trên khoảng nào?',options:['(−2; 2)','(2; +∞)','(−∞; −2)'],correct:0,why:'Giải bất phương trình 3x² − 12 < 0, ta được −2 < x < 2.'};
  const base=subject==='Toán học'?[...quiz.slice(0,2),extra]:quiz;
  return level==='Cơ bản'?base.slice(0,2):level==='Nâng cao'&&!base.includes(extra)?[...base,extra]:base;
}
function clockText() {
  const seconds=practice.phase==='running'?Math.max(0,Math.ceil((practice.expires-Date.now())/1000)):practice.remaining;
  const time = `${Math.floor(seconds/60)}:${String(seconds%60).padStart(2,'0')}`;
  return t('Thời gian còn lại: {time}',{time});
}
function updateQuiz() {
  const work=$('quiz-work');
  if (work) work.innerHTML=quizWorkspace();
}
function startClock() {
  clearInterval(practice.timer);
  practice.expires=Date.now()+practice.remaining*1000;
  practice.phase='running';
  practice.timer=setInterval(()=>{
    if (Date.now()>=practice.expires) {gradePractice();return;}
    const clock=$('quiz-clock'); if (clock) clock.textContent=clockText();
  },250);
}
const aiPrompts = [
  ['Giải thích ngữ pháp IELTS','Khi viết IELTS, dùng hiện tại đơn để diễn đạt nhận định chung. Ví dụ: “Public transport reduces traffic.” Nếu muốn nhấn mạnh quá trình đang diễn ra, dùng hiện tại tiếp diễn.'],
  ['Tạo đề Reading IELTS','Bạn có thể bắt đầu với đề Reading mẫu chủ đề năng lượng tái tạo.'],
  ['Gợi ý tài liệu ôn thi','Bạn có thể đọc một bài mẫu Writing Task 2, sau đó ghi lại cách lập luận và luyện viết theo đề khác.'],
  ['Cách học hiệu quả','Chia buổi học thành các phiên ngắn. Sau mỗi phiên, tự kể lại nội dung mà không nhìn tài liệu và đánh dấu phần còn vướng.'],
  ['Dịch đoạn văn này','Hãy gửi đoạn cần dịch để chuẩn bị câu hỏi. Bản demo có ví dụ “Learning takes practice” nghĩa là “Việc học cần luyện tập”.'],
  ['Viết đoạn văn mẫu','Ví dụ: Public transport benefits cities in two ways. It reduces the number of private cars on the road and makes daily travel more affordable for commuters.']
];
const sampleAnswers = [
  {tokens:['trich dan','cite','citation','paraphrase'], answer:'Có. Nếu bạn sử dụng ý tưởng hoặc số liệu từ một nguồn, hãy ghi nguồn ngay cả khi đã diễn đạt lại bằng lời của mình.'},
  {tokens:['speaking'], answer:'Chọn một chủ đề Part 1, trả lời trong hai đến ba câu rồi thu âm để nghe lại.'},
  {tokens:['dao ham','ham so','derivative','function'], answer:'Với f(x) = x² − 4x + 3, đạo hàm là f′(x) = 2x − 4.'}
];
function assistantPage() {
  if (learningContent && !liveAssistant()) return banner('Hỏi AI','Trợ lý học tập đang tạm ẩn.',pageBanners.ai);
  const savedChat=read('nm-assistant-chat');
  const config=liveAssistant();
  const prompts=config?config.suggestions.map((entry)=>[localized(entry.prompt)]):aiPrompts;
  const suggestions=prompts.map(([title],i)=>`<button class="chip" data-ai-prompt="${i}">${t(title)} →</button>`).join('');
  const configuredShortcuts = config
    ? config.suggestions.slice(0,2).map((item,index)=>`<button data-ai-prompt="${index}">${icon('spark')} ${esc(localized(item.prompt))} →</button>`).join('')
    : `<button data-ai-prompt="0">${icon('spark')} ${t('Giải thích kiến thức →')}</button><button data-ai-prompt="3">${icon('people')} ${t('Mẹo học tập →')}</button>`;
  const chat=`<section class="panel assistant-room"><div class="chat-stream" aria-live="polite" id="ai-stream">
    <div class="chat-turn"><img src="${image('ai-art')}" alt=""><div><strong>${esc(config?localized(config.greeting):t('Xin chào! Mình là Pororo.'))}</strong><p>${esc(config?localized(config.intro):t('Hãy chọn một gợi ý hoặc nhập câu hỏi để thử trợ lý học tập.'))}</p><small>${t('Bản demo dùng câu trả lời mẫu.')}</small></div></div>
    <div class="chat-suggestions"><h3>${icon('spark')} ${t('Gợi ý câu hỏi nhanh')}</h3><div class="chips">${suggestions}</div></div>
    ${savedChat.map((entry)=>`<div class="chat-turn is-user"><div>${esc(entry.suggested?localized(entry.question):entry.question)}</div></div><div class="chat-turn"><img src="${image('ai-art')}" alt=""><div>${esc(localized(entry.answer))}${entry.resource && libraryDocuments().some((doc)=>doc.id===entry.resource)?`<p><button class="subtle" data-doc="${esc(entry.resource)}">${t('Xem tài liệu')}</button></p>`:''}${entry.link?`<p><a class="text-link" href="${paths[entry.link]}">${t(entry.link==='quiz'?'Mở đề thi thử →':'Mở kho tài liệu →')}</a></p>`:''}</div></div>`).join('')}
    </div><form id="ai-form" class="chat-form"><input name="message" placeholder="${t('Nhập câu hỏi của bạn tại đây…')}" aria-label="${t('Câu hỏi cho Pororo')}" required maxlength="600"><button class="primary" aria-label="${t('Gửi câu hỏi')}">${icon('send')}</button></form></section>`;
  return split(banner('Hỏi AI – Trợ lý học tập của bạn','Hỏi về học phần, cách viết báo cáo hoặc tìm tài liệu ôn tập cùng Pororo.', pageBanners.ai,
      badgeRow([['spark','Giải thích kiến thức'],['book','Gợi ý học tập'],['quiz','Đề thi thử']]))+chat,
    sideCard('Các tính năng nổi bật','',`<div class="assistant-shortcuts"><a href="${paths.quiz}">${icon('quiz')} ${t('Luyện đề thử →')}</a><a href="${paths.library}">${icon('book')} ${t('Tìm tài liệu →')}</a>${configuredShortcuts}</div>`)+
    sideCard('Trợ lý học tập','ai-art',statusText('Thử lại với một cuộc trò chuyện mới.')+featureButton('Xóa cuộc trò chuyện mẫu','clear-chat','secondary'),'side-purple'));
}
function sendAssistant(question, index) {
  const config=liveAssistant();
  let entry;
  if (schoolLevelTopic(question)) {
    entry={question,answer:'Pororo tập trung vào học phần và kỹ năng học đại học. Bạn có thể hỏi về cách ôn tập, viết báo cáo hoặc làm đồ án.',suggested:false};
  } else if (config) {
    const match=index===undefined?config.suggestions.find((item)=>Object.values(item.prompt).some((label)=>normalize(label)===normalize(question))):config.suggestions[index];
    entry={question:index!==undefined && match?match.prompt:question,answer:match?.answer ?? config.fallback,
      resource:match?.resource,link:match?.destination,suggested:index!==undefined && Boolean(match)};
  } else {
    const matched=index===undefined ? aiPrompts.findIndex(([prompt])=>[prompt,t(prompt,{},'en')].some((label)=>normalize(question)===normalize(label))) : index;
    const fallback=sampleAnswers.find(({tokens})=>tokens.some((token)=>normalize(question).includes(token)));
    const answer=aiPrompts[matched]?.[1] || fallback?.answer || 'Mình có các gợi ý mẫu về IELTS, công thức Toán và phương pháp học. Bạn có thể chọn một câu hỏi nhanh hoặc tìm tài liệu theo chủ đề.';
    entry={question,answer,link:matched===1?'quiz':matched===2?'library':null,suggested:index!==undefined};
  }
  write('nm-assistant-chat',[...read('nm-assistant-chat'),entry].slice(-20));
  render();
  const stream=$('ai-stream');
  stream.scrollTop=stream.scrollHeight;
  $('ai-form').elements.message.focus();
}

const richPages = {library:libraryPage,market:marketPage,qa:()=>discussionPage(false),community:()=>discussionPage(true),courses:()=>learningCoursePage(),quiz:quizPage,ai:assistantPage};
function restorePagePreferences() {
  const dark=read('nm-theme').includes('dark');
  document.documentElement.classList.toggle('dark',dark);
  document.querySelector('[data-feature="theme"]').setAttribute('aria-pressed',dark);
}
function openPost(id) {
  const post=searchablePosts().find((item)=>item.id===id);
  if (!post) return;
  const replies=read('nm-replies-'+id);
  const shared=boardReplies(id);
  dialog(postTitle(post),`<p><strong>${esc(sellerName(post.name))}</strong> · ${esc(t(post.category))}</p><p>${esc(postBody(post))}</p>
    ${post.document?`<button class="subtle" data-doc="${post.document}">${t('Xem tài liệu mẫu')}</button>`:''}
    <h3>${t('Trả lời ({count})',{count:replies.length+shared.length})}</h3>${replies.map((reply)=>`<p class="reply-box">${esc(reply)}</p>`).join('')}
    ${shared.map((reply)=>`<div class="reply-box"><strong>${esc(reply.name)}</strong><p>${esc(boardText(reply.content,'body'))}</p>${reportButton(reply)}</div>`).join('')}${reportButton(post.board)}
    <form class="dialog-copy" id="reply-form" data-id="${id}"><label>${t('Thêm trả lời')}<textarea name="body" required maxlength="1000"></textarea></label><button class="primary">${t('Lưu trả lời')}</button></form>`);
}
function openMessage(name, intro) {
  const key='nm-messages-'+name;
  pageState.thread={name,intro};
  dialog(t('Trò chuyện với {name}',{name:sellerName(name)}),`<p class="reply-box">${esc(intro)}</p>${read(key).map((message)=>`<p class="reply-box mine">${esc(message)}</p>`).join('')}
    <small>${t('Tin nhắn thử được lưu trên trình duyệt này.')}</small><form class="dialog-copy" id="seller-message-form"><input name="message" aria-label="${t('Tin nhắn')}" placeholder="${t('Nhập tin nhắn...')}" required maxlength="400"><button class="primary">${t('Gửi tin nhắn')}</button></form>`);
}
function openFeature(action) {
  switch (action) {
    case 'theme': write('nm-theme',document.documentElement.classList.contains('dark')?[]:['dark']); restorePagePreferences(); break;
    case 'notifications': dialog(t('Thông báo'),`<p>${t('Bạn chưa có thông báo mới.')}</p>`); break;
    case 'upgrade': dialog(t('Nâng cấp tài khoản'),`<p>${t('Các quyền lợi dự kiến gồm kho tài liệu mở rộng, đề luyện nâng cao và trợ lý học tập. Bản demo chưa nhận thanh toán.')}</p>`); break;
    case 'grid': case 'list': pageState.list=action==='list'; render(); break;
    case 'sell': if(publicBoard && !requireBoardSignIn())break; dialog(t('Đăng bán tài liệu'),`<form id="listing-form" class="dialog-copy"><label>${t('Tên tài liệu')}<input name="title" required maxlength="90"></label><label>${t('Danh mục')}<select name="subject">${subjects.slice(1).map((subject)=>`<option value="${esc(subject)}">${esc(t(subject))}</option>`).join('')}</select></label><label>${t('Giá (₫)')}<input name="price" type="number" min="1000" max="100000000" required></label><label>${t('Mô tả')}<textarea name="body" required maxlength="500"></textarea></label><button class="primary">${t(publicBoard?'Gửi duyệt':'Lưu tin đăng mẫu')}</button></form>`); break;
    case 'new-post': case 'ask-post': case 'share-post':
      if(publicBoard && !requireBoardSignIn())break;
      dialog(t(action==='ask-post'?'Đặt câu hỏi':action==='share-post'?'Chia sẻ một tài liệu':'Đăng bài mới'),`
      <form id="new-post-form" class="dialog-copy"><label>${t('Tiêu đề')}<input name="title" required maxlength="140"></label><label>${t('Chủ đề')}<select name="category">${postFilters.slice(1).map((type)=>`<option value="${esc(type)}" ${action==='share-post'&&type==='Chia sẻ tài liệu'?'selected':''}>${esc(t(type))}</option>`).join('')}</select></label><label>${t('Nội dung')}<textarea name="body" required maxlength="1600"></textarea></label><button class="primary">${t(publicBoard?'Gửi duyệt':'Lưu bài đăng')}</button></form>`);
      break;
    case 'toggle-lessons': pageState.allLessons=!pageState.allLessons; render(); break;
    case 'resume-lesson': {
      const next=courseLessons.findIndex((_,i)=>!read('nm-course-done').includes(i));
      pageState.lesson=Math.max(0,next); pageState.allLessons=pageState.lesson>=5; pageState.courseTab='lecture'; render();
      document.querySelector('.lesson-notes').scrollIntoView({block:'nearest'});
      break;
    }
    case 'open-lesson': {
      const lesson=courseLessons[pageState.lesson];
      dialog(t(lesson[0]),`<p>${esc(t(lesson[2]))}</p>${featureButton('Đánh dấu hoàn thành','complete-lesson')}`);
      break;
    }
    case 'complete-lesson': {
      const done=read('nm-course-done');
      if (!done.includes(pageState.lesson)) write('nm-course-done',[...done,pageState.lesson]);
      if ($('dialog').open) $('dialog').close();
      render(); toast('Đã lưu tiến độ bài học'); break;
    }
    case 'start-test': beginPractice();break;
    case 'retry-grade': gradePractice();break;
    case 'pause-test':
      if (practice.phase==='paused') startClock();
      else {practice.remaining=Math.max(0,Math.ceil((practice.expires-Date.now())/1000)); clearInterval(practice.timer); practice.phase='paused';}
      updateQuiz(); break;
    case 'previous-question': practice.index--; updateQuiz(); break;
    case 'next-question':
      if (practice.index===practice.questions.length-1) gradePractice(); else {practice.index++;updateQuiz();}
      break;
    case 'clear-chat': dialog(t('Xóa cuộc trò chuyện mẫu'),`<p>${t('Lịch sử hỏi đáp trong trình duyệt này sẽ được xóa.')}</p>`+featureButton('Xóa lịch sử','confirm-clear-chat')); break;
    case 'confirm-clear-chat': write('nm-assistant-chat',[]); $('dialog').close(); render(); break;
  }
}
document.addEventListener('click',(event)=>{
  const button=event.target.closest('button');
  if (!button) return;
  const d=button.dataset;
  if (d.feature) openFeature(d.feature);
  if (d.catalog) {pageState[route()]=d.catalog;render();}
  if (d.postFilter) {pageState[route()]=d.postFilter;render();}
  if (d.post) openPost(d.post);
  if (d.like) {
    const liked=read('nm-likes');
    write('nm-likes',liked.includes(d.like)?liked.filter((item)=>item!==d.like):[...liked,d.like]);
    render();
  }
  if (d.message) {
    const item=allDocuments().find((entry)=>entry.id===d.message);
    if (item?.board?.live) showSellerThread(item.id);
    else if (item) openMessage(item.seller || 'StudyHub Pororo',t('Tài liệu quan tâm: {title}',{title:documentTitle(item)}));
  }
  if (d.inbox!==undefined) {
    const [name,intro]=miniConversations[Number(d.inbox)];
    openMessage(name,t(intro));
  }
  if (d.lesson!==undefined) {pageState.lesson=Number(d.lesson);pageState.courseTab='lecture';render();}
  if (d.courseTab) {pageState.courseTab=d.courseTab;render();}
  if (d.quizSubject) {practice.subject=d.quizSubject;render();}
  if (d.quizLevel) {practice.level=d.quizLevel;render();}
  if (d.aiPrompt!==undefined) {
    const index=Number(d.aiPrompt);
    const config=liveAssistant();
    const prompt=config?localized(config.suggestions[index]?.prompt):aiPrompts[index]?.[0];
    if(prompt)sendAssistant(prompt,index);
  };
});
document.addEventListener('change',(event)=>{
  const target=event.target;
  if (target.id==='market-sort') {pageState.sort=target.value;render();}
  if (target.id==='discussion-sort') {pageState[route()+'Sort']=target.value;render();}
  if (target.id==='managed-exam') {practice.examId=target.value;render();}
  if (target.id==='quiz-minutes') practice.minutes=Number(target.value);
  if (target.name==='quiz-choice' && practice.phase==='running') practice.answers[practice.index]=Number(target.value);
});
document.addEventListener('submit',(event)=>{
  const form=event.target;
  if (!['ai-form','listing-form','new-post-form','reply-form','seller-message-form'].includes(form.id)) return;
  event.preventDefault();
  const field=(name)=>String(new FormData(form).get(name)||'').trim();
  if (['listing-form','new-post-form'].includes(form.id) && schoolLevelTopic(field('title'))) {
    toast('Vui lòng đăng nội dung dành cho sinh viên đại học.');return;
  }
  if (form.id==='ai-form' && field('message')) sendAssistant(field('message'));
  if (publicBoard && (form.id==='listing-form' || form.id==='new-post-form' || form.id==='reply-form' && publicBoard.some((item)=>item.id===form.dataset.id))) {
    submitBoardForm(form,field);return;
  }
  if (form.id==='reply-form' && field('body')) {
    const key='nm-replies-'+form.dataset.id;
    if (!write(key,[...read(key),field('body')])) {toast('Trình duyệt không lưu được trả lời');return;}
    openPost(form.dataset.id);render();
  }
  if (form.id==='seller-message-form' && field('message') && pageState.thread) {
    const {name,intro}=pageState.thread;
    if (!write('nm-messages-'+name,[...read('nm-messages-'+name),field('message')])) {toast('Trình duyệt không lưu được tin nhắn');return;}
    openMessage(name,intro);
  }
  if (form.id==='listing-form' || form.id==='new-post-form') {
    const title=field('title'), body=field('body');
    if (!title || !body) {toast('Nhập tiêu đề và nội dung');return;}
    const listing=form.id==='listing-form';
    const key=listing?'nm-listings':'nm-posts';
    const entry=listing
      ? {id:makeId(),title,body,subject:field('subject'),price:Number(field('price')),desc:'Tin đăng mẫu',art:'cover-writing',seller:'Bạn'}
      : {id:makeId(),title,body,name:'Bạn',category:field('category'),tags:[field('category')]};
    if (!write(key,[entry,...read(key)])) {toast('Trình duyệt không lưu được nội dung');return;}
    pageState[route()]='Tất cả';
    $('dialog').close();render();toast(listing?'Đã lưu tin đăng trên trình duyệt':'Đã lưu bài đăng trên trình duyệt');
  }
});
