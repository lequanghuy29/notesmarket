let learningContent;
const localized = (value) => typeof value==='string' ? t(value) : value?.[siteLanguage.get()] ?? '';
const learningForUniversity = (kind) => learningContent?.filter(({kind:entryKind,content})=>
  entryKind===kind && !schoolLevelTopic(content.title?.vi,content.title?.en)) ?? [];
const liveCourses = () => learningForUniversity('course');
const liveExams = () => learningForUniversity('exam');
const liveAssistant = () => learningContent?.find((entry)=>entry.kind==='assistant')?.content;
let activeCourseId;
let activeLessonId;
let courseShowAll = false;
let courseAccountProgress = new Map();
let progressRequest;
let progressGeneration = 0;
let savingProgress = false;

const foundationCourse = {
  id:'ielts-foundation',
  content:{
    title:{vi:'IELTS Foundation',en:'IELTS Foundation'},
    description:{
      vi:'Bắt đầu hành trình IELTS với bài học nền tảng cho cả bốn kỹ năng.',
      en:'Build a foundation in all four IELTS skills.'
    },
    level:'Cơ bản',
    chapters:[{lessons:courseLessons}]
  }
};
const availableCourses = () => learningContent ? liveCourses() : [foundationCourse];
const courseHref = (course) => course.id==='ielts-foundation' ? ieltsCoursePath : paths.courses+'?course='+encodeURIComponent(course.id);
const requestedCourse = () => new URLSearchParams(location.search).get('course')
  ?? (location.pathname.replace(/\/$/,'')===ieltsCoursePath?'ielts-foundation':null);
function selectedCourse() {
  const id = requestedCourse();
  return id ? liveCourses().find((course)=>course.id===id) : undefined;
}
const courseLessonsFor = (course) => course.content.chapters.flatMap((chapter)=>chapter.lessons);
function courseCards(courses) {
  if (!courses.length) return '<p class="empty">'+t('Chưa có khóa học được xuất bản.')+'</p>';
  return `<div class="student-course-grid">${courses.map((course)=>`<article class="panel student-course">
    <span class="bubble">${icon('play')}</span>
    <div><h3><a href="${courseHref(course)}">${esc(localized(course.content.title))}</a></h3>
      <p>${esc(localized(course.content.description))}</p>
      <small>${esc(t(course.content.level))} · ${t('{count} bài học',{count:courseLessonsFor(course).length})}</small>
    </div>
  </article>`).join('')}</div>`;
}
function lessonFor(course) {
  if (activeCourseId!==course.id) {
    activeCourseId=course.id;activeLessonId=undefined;courseShowAll=false;pageState.courseTab='lecture';
  }
  const lessons=courseLessonsFor(course);
  return lessons.find((lesson)=>lesson.id===activeLessonId) ?? lessons[0];
}
function courseCompletions(course) {
  const stored=pororoApi.hasSession()?courseAccountProgress.get(course.id) ?? []:read('pororo-course-'+course.id);
  const legacy=course.id==='ielts-foundation' && !pororoApi.hasSession()
    ? read('nm-course-done').filter(Number.isInteger).map((index)=>'lesson-'+(index+1)) : [];
  return new Set([...stored,...legacy]);
}
async function refreshCourseProgress(force=false) {
  const course=route()==='courses'?selectedCourse():null;
  if (!course || !pororoApi.hasSession() || progressRequest || savingProgress || (!force && courseAccountProgress.has(course.id)))return;
  const generation=progressGeneration;
  progressRequest=course.id;
  try {
    const data=await pororoApi.rpc('pororo_course_progress',{course_id:course.id});
    if(generation!==progressGeneration || savingProgress)return;
    const old=courseAccountProgress.get(course.id);
    courseAccountProgress.set(course.id,data);
    if(route()==='courses' && selectedCourse()?.id===course.id && JSON.stringify(old)!==JSON.stringify(data))render();
  } catch { /* The lesson remains readable while progress is unavailable. */ }
  finally { if(generation===progressGeneration)progressRequest=undefined; }
}
function resetCourseProgress() {
  progressGeneration++;progressRequest=undefined;savingProgress=false;courseAccountProgress=new Map();
}
function courseVideo(lesson) {
  const url=lesson.video;
  if (!url) return '';
  if (/^https:\/\/www\.youtube-nocookie\.com\/embed\/[\w-]{11}$/.test(url)) return '<iframe class="learning-video" src="'+esc(url)+
    '" title="'+esc(localized(lesson.title))+'" loading="lazy" referrerpolicy="strict-origin-when-cross-origin" allowfullscreen></iframe>';
  if (/^https:\/\/[^\s<>"]+\.mp4(?:\?[^\s<>"]*)?$/.test(url)) return '<video class="learning-video" controls preload="metadata" src="'+esc(url)+'"></video>';
  return '';
}
function lessonBody(course,lesson) {
  if (lesson.locked) return '<p>'+t('Đăng nhập để học bài này.')+'</p><a class="primary" href="/dang-nhap">'+t('Đăng nhập')+'</a>';
  const done=courseCompletions(course).has(lesson.id);
  return courseVideo(lesson)+'<p class="resource-reading">'+esc(localized(lesson.body))+'</p>'+
    (done?'<span class="tag">'+t('✓ Đã hoàn thành')+'</span>':featureButton('Đánh dấu hoàn thành','managed-complete','subtle'));
}
function learningCoursePage() {
  const id = requestedCourse();
  if (!id) return banner('Khóa học','Chọn khóa học theo môn và kỹ năng bạn cần trong kỳ học.',pageBanners.courses)+courseCards(availableCourses());
  if (!learningContent) return id===foundationCourse.id ? coursePage() :
    banner('Khóa học','Đang tải nội dung khóa học…',pageBanners.courses);
  const course=selectedCourse();
  const art=pageBanners.courses;
  if (!course) return banner('Khóa học','Khóa học này hiện không khả dụng.',art)+courseCards(availableCourses());
  const data=course.content;
  const lesson=lessonFor(course);
  const lessons=courseLessonsFor(course);
  const done=courseCompletions(course);
  const count=lessons.filter((step)=>done.has(step.id)).length;
  const percent=Math.round(count/lessons.length*100);
  const tabs=[['lecture','Bài giảng'],['materials','Tài liệu đính kèm'],['discussion','Thảo luận']];
  const related=libraryDocuments().find((item)=>item.id===lesson.resource);
  const material=lesson.locked?lessonBody(course,lesson):related
    ? '<button class="subtle" data-doc="'+related.id+'">'+esc(documentTitle(related))+'</button>' : statusText('Bài học chưa có tài liệu đính kèm.');
  const details=pageState.courseTab==='discussion' ? courseDiscussion() :
    pageState.courseTab==='materials' ? material : lessonBody(course,lesson);
  const selector=liveCourses().length>1?'<label class="learning-select">'+t('Chọn khóa học')+
    '<select id="managed-course">'+liveCourses().map((item)=>'<option value="'+item.id+'" '+(item.id===course.id?'selected':'')+'>'+
    esc(localized(item.content.title))+'</option>').join('')+'</select></label>':'';
  let shown=0;
  const outline=data.chapters.map((chapter)=>{
    const items=chapter.lessons.map((step)=>{
      const number=++shown;
      if (!courseShowAll && number>5) return '';
      const checked=step.id===lesson.id;
      return '<button class="lesson-button '+(checked?'chosen':'')+'" data-managed-lesson="'+step.id+'" aria-pressed="'+checked+'">'+
        icon('play')+'<span>'+esc(t('Bài {number}: {title}',{number,title:localized(step.title)}))+'</span><small>'+
        (step.locked?'🔒':done.has(step.id)?'✓':t('{count} phút',{count:step.minutes}))+'</small></button>';
    }).join('');
    return items?'<h3 class="course-chapter">'+esc(localized(chapter.title))+'</h3>'+items:'';
  }).join('');
  return banner(esc(localized(data.title)),esc(localized(data.description)),art,
    badgeRow([['quiz',data.level],['play',t('{count} bài học',{count:lessons.length})]])+
    '<div class="actions"><a class="secondary" href="'+paths.courses+'">'+t('Tất cả khóa học')+'</a>'+
    featureButton('Bắt đầu học →','managed-open')+'</div>')+
    '<div class="course-layout"><aside class="panel course-list"><h2>'+t('Nội dung khóa học')+'</h2>'+selector+outline+
    (lessons.length>5?featureButton(courseShowAll?'Thu gọn':'Xem tất cả bài học','managed-toggle','subtle'):'')+'</aside>'+
    '<div class="course-center"><div class="lesson-preview"><img src="'+image('london')+'" alt="'+t('Minh họa London và tháp Big Ben')+
    '"><div><span>'+esc(localized(data.title))+'</span><h2>'+esc(localized(lesson.title))+'</h2>'+featureButton('▶ Mở bài giảng','managed-open')+
    '</div></div><section class="panel lesson-notes"><div class="tabs">'+tabs.map(([key,label])=>'<button class="'+(pageState.courseTab===key?'active':'')+
    '" data-course-tab="'+key+'" aria-pressed="'+(pageState.courseTab===key)+'">'+t(label)+'</button>').join('')+'</div>'+details+'</section></div>'+
    '<aside class="reference-aside">'+sideCard('Tiến độ học tập','','<div class="course-progress"><div class="progress-ring" style="--progress:'+
    percent+'%"><strong>'+percent+'%</strong></div><p><strong>'+count+' / '+lessons.length+'</strong><br>'+t('bài đã hoàn thành')+
    '</p></div>'+featureButton('Tiếp tục học →','managed-resume'))+
    sideCard('Thông tin khóa học','',statusText(data.level))+sideCard('Tài liệu liên quan','',material)+'</aside></div>';
}

async function learningCourseAction(action) {
  const course=selectedCourse();
  if (!course) return;
  const lesson=lessonFor(course);
  if (action==='managed-open') dialog(localized(lesson.title),lessonBody(course,lesson));
  if (action==='managed-toggle') {courseShowAll=!courseShowAll;render();}
  if (action==='managed-resume') {
    const lessons=courseLessonsFor(course);
    const done=courseCompletions(course);
    const next=lessons.find((item)=>!item.locked && !done.has(item.id)) ?? lessons[0];
    activeLessonId=next.id;courseShowAll ||= lessons.indexOf(next)>=5;pageState.courseTab='lecture';render();
    document.querySelector('.lesson-notes')?.scrollIntoView({block:'nearest'});
  }
  if (action!=='managed-complete' || lesson.locked || savingProgress) return;
  savingProgress=true;
  const generation=progressGeneration;
  try {
    if (pororoApi.hasSession()) {
      const done=await pororoApi.rpc('pororo_course_progress',{course_id:course.id,lesson_id:lesson.id});
      if(generation!==progressGeneration) return;
      courseAccountProgress.set(course.id,done);
    } else if (!write('pororo-course-'+course.id,[...new Set([...courseCompletions(course),lesson.id])])) {
      throw Error();
    }
    if (route()==='courses' && selectedCourse()?.id===course.id) {
      if ($('dialog').open) $('dialog').close();
      render();toast('Đã lưu tiến độ bài học');
    }
  } catch { toast('Chưa lưu được tiến độ. Hãy thử lại.'); }
  finally { if(generation===progressGeneration)savingProgress=false; }
}

document.addEventListener('click',(event)=>{
  const button=event.target.closest('button');
  if (!button) return;
  if (button.dataset.managedLesson) {
    activeLessonId=button.dataset.managedLesson;pageState.courseTab='lecture';render();
  }
  if (button.dataset.feature?.startsWith('managed-')) learningCourseAction(button.dataset.feature);
});
document.addEventListener('change',(event)=>{
  if (event.target.id==='managed-course') {
    const url=new URL(paths.courses,location.origin);
    url.searchParams.set('course',event.target.value);
    navigate(url);
  }
});

function selectedExams() {
  const exams=liveExams().filter(({content})=>content.subject===practice.subject && content.level===practice.level);
  return exams;
}
function selectedExam() {
  const exams=selectedExams();
  return exams.find((exam)=>exam.id===practice.examId) ?? exams[0];
}
function examSettings() {
  const exam=selectedExam();
  const options=selectedExams();
  if (!options.length) return '<p>'+t('Chưa có đề thi phù hợp.')+'</p>';
  return '<label class="learning-select">'+t('Chọn đề thi')+'<select id="managed-exam">'+options.map((item)=>
    '<option value="'+item.id+'" '+(item.id===exam.id?'selected':'')+'>'+esc(localized(item.content.title))+'</option>').join('')+'</select></label>'+
    (exam.content.skill?'<p>'+t('Kỹ năng')+': '+esc(exam.content.skill)+'</p>':'')+
    '<p>'+t('Thời gian làm bài')+': '+t('{count} phút',{count:exam.content.minutes})+'</p>';
}
function beginPractice() {
  if (['grading','running','paused','grade-error'].includes(practice.phase))return;
  const exam=learningContent?selectedExam():null;
  if (learningContent && !exam) return;
  practice.runExam=exam;
  practice.runSubject=practice.subject;
  practice.runLevel=practice.level;
  practice.questions=exam?exam.content.items:practiceBank(practice.subject,practice.level);
  practice.answers=[];practice.index=0;practice.score=0;practice.review=[];
  practice.remaining=(exam?.content.minutes ?? practice.minutes)*60;
  startClock();render();
}

async function gradePractice() {
  if (practice.phase==='grading' || practice.phase==='done' || practice.phase==='ready')return;
  clearInterval(practice.timer);
  practice.phase='grading';
  if(route()==='quiz')render();
  const exam=practice.runExam;
  try {
    const answers=Array.from({length:practice.questions.length},(_,i)=>practice.answers[i]??null);
    const result=exam?await pororoApi.rpc('pororo_grade_exam',{exam_id:exam.id,exam_revision:exam.revision,answers}):{
      score:practice.questions.filter((q,i)=>q.correct===answers[i]).length,total:practice.questions.length,review:practice.questions
    };
    const history={subject:practice.runSubject,level:practice.runLevel,score:result.score,total:result.total};
    practice.score=result.score;practice.review=result.review;practice.phase='done';
    write('nm-quiz-results',[history,...read('nm-quiz-results')].slice(0,10));
  } catch { practice.phase='grade-error'; }
  if(route()==='quiz')render();
}

async function publicLearningRefresh() {
  const version=progressGeneration;
  try {
    const next=await pororoApi.publicLearning();
    if (!Array.isArray(next) || version!==progressGeneration || JSON.stringify(next)===JSON.stringify(learningContent))return;
    const chat=$('ai-form')?.elements.message.value;
    learningContent=next;
    if (['courses','search'].includes(route()) || route()==='quiz' && ['ready','done'].includes(practice.phase) || route()==='ai')render();
    if (chat!==undefined && $('ai-form')) $('ai-form').elements.message.value=chat;
    refreshCourseProgress();
  } catch { /* Retain the last working learning material. */ }
}
