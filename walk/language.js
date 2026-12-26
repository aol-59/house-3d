// Translate the presentation layer only. Model identifiers, room matching and saved settings stay stable.
const houseLanguage=(()=>{
 const dictionary=new Map();
 function pairs(lines){
  for(const line of lines.trim().split('\n').filter(Boolean)){
   const [en,ar]=line.split('|');
   if(!ar)throw Error('Missing translation: '+en);
   dictionary.set(en,ar);
  }
 }
 pairs(`
Walk mode|التجول
House tour|جولة بالصور
Choose floor and starting point|اختر الدور ونقطة البداية
Hide overlays · V|إخفاء أدوات العرض · V
Show overlays · V|إظهار أدوات العرض · V
Original|السابق
Ground floor comparison|مقارنة الدور الأرضي
Dressing room|غرفة الملابس






TV cabinet power|مقبس خزانة التلفزيون
TV cabinet data|منفذ شبكة خزانة التلفزيون
TV wall|جدار التلفزيون
Corner sofa|كنبة الزاوية
Skylit majlis|مجلس العائلة
Sofa view|منظر من الكنبة
Turn TV off|إطفاء التلفزيون
Turn TV on|تشغيل التلفزيون
Show walnut slats|إظهار شرائح الخشب
Hide walnut slats|إخفاء شرائح الخشب
Family entry|مدخل العائلة
Glass entrance|المدخل الزجاجي
Majlis TV|تلفزيون المجلس
Sun path|مسار الشمس
Lower stair window|نافذة الدرج السفلية
Upper stair window|نافذة الدرج العلوية
Curtains|الستائر
All curtains|جميع الستائر
Choose curtains|اختر الستائر
Majlis skylight|فتحة سقف المجلس
Storage skylight|فتحة سقف المستودع
Open curtains|فتح الستائر
Close curtains|إغلاق الستائر
Skylight blind open|نسبة فتح ستارة السقف
Minimize|تصغير
Riyadh · South facing|الرياض · الواجهة جنوبية
Riyadh time|توقيت الرياض
Daylight only|ضوء النهار فقط
Play full day|تشغيل يوم كامل
Elevation|الارتفاع
Bearing|السمت
Date|التاريخ
Sunrise|الشروق
Solar noon|الظهر الشمسي
Sunset|الغروب
Now|الآن
Playback speed|سرعة المحاكاة
2 min/s|٢ د/ث
10 min/s|١٠ د/ث
30 min/s|٣٠ د/ث
60 min/s|٦٠ د/ث
Adjust TV stand|ضبط حامل التلفزيون
Height|الارتفاع
Swivel|الدوران
Tilt|الإمالة
Reset stand|إعادة ضبط الحامل
Majlis privacy|خصوصية المجلس
Entrance curtains|ستائر المدخل
Majlis side curtains|ستائر المجلس الجانبية
Open entrance curtains|فتح ستائر المدخل
Close entrance curtains|إغلاق ستائر المدخل
Open majlis side curtains|فتح ستائر المجلس الجانبية
Close majlis side curtains|إغلاق ستائر المجلس الجانبية
serving point|مكان التقديم
charging|شحن
Driver entrance|مدخل السائق
Driver suite|غرفة السائق
Driver bathroom|حمام السائق
Open street door · E|افتح باب الشارع · E
Close street door · E|أغلق باب الشارع · E
Terrace living room|صالة السطح
Terrace sofa|كنبة صالة السطح
Gaming room|غرفة الألعاب
Turn monitor on|تشغيل شاشة الألعاب
Turn monitor off|إطفاء شاشة الألعاب
Room dimensions|أبعاد الغرفة
Hide dimensions|إخفاء الأبعاد
Show dimensions|إظهار الأبعاد
Bedside charging|شحن بجانب السرير
Sofa end|طرف الكنبة
Reading lamp|مصباح القراءة
TV power|كهرباء التلفزيون
TV data|شبكة التلفزيون
stair and hall|الدرج والممر
terrace lounge and landing|صالة السطح والبسطة
Inside terrace lounge|داخل صالة السطح
gaming room ceiling|سقف غرفة الألعاب
Sliding wall|الباب المخفي
Tall window|النافذة الطويلة
Garden bedroom|غرفة نوم الحوش
En suite|الحمام الخاص
Storage|المستودع
Storage entrance|مدخل المستودع
Living room renders|صور الصالة
Living room renders ↗|صور الصالة ↗
Step clear of the door|ابتعد قليلاً عن الباب
Open suite door · E|افتح باب الجناح · E
Close suite door · E|أغلق باب الجناح · E
Open hidden door · E|افتح الباب المخفي · E
Open entry door · E|افتح باب المدخل · E
Open bedroom door · E|افتح باب غرفة النوم · E
Open bathroom door · E|افتح باب الحمام · E
Open storage door · E|افتح باب المستودع · E
Close hidden door · E|أغلق الباب المخفي · E
Close entry door · E|أغلق باب المدخل · E
Close bedroom door · E|أغلق باب غرفة النوم · E
Close bathroom door · E|أغلق باب الحمام · E
Close storage door · E|أغلق باب المستودع · E

Proposed|المقترح
Moved clear of furniture|تم التحرك بعيدًا عن الأثاث
Furniture comparison|مقارنة الأثاث
Jump to room…|انتقل إلى غرفة…
Rendered tour ↗|جولة بالصور ↗
Rendered tour|جولة بالصور
House lighting|إضاءة المنزل
Day|نهار
Night|ليل
N to switch|للتبديل اضغط N
View|العرض
View settings|إعدادات العرض
Hide furniture|إخفاء الأثاث
Show furniture|إظهار الأثاث
Preparing view…|جارٍ تجهيز العرض…
Move into the aisle and try again|انتقل إلى الممر وحاول مجددًا
Retry loading furniture view|أعد تحميل الأثاث
Walking speed|سرعة المشي
Eye height|ارتفاع العين
Field of view|مجال الرؤية
Set eye height to the distance from the floor to your eyes. The angle spans the longer screen edge.|اضبط ارتفاع العين حسب المسافة بين الأرض وعينيك. تُقاس زاوية الرؤية على الضلع الأطول للشاشة.
change walking speed|تغيير سرعة المشي
hold for double speed|اضغط مطولًا لمضاعفة السرعة
show or hide furniture|إظهار الأثاث أو إخفاؤه
switch current lights|تبديل إضاءة المكان
switch day / night|التبديل بين النهار والليل
look up / down|النظر لأعلى أو لأسفل
level gaze|تسوية النظر
walk|المشي
turn|الدوران
sidestep|الحركة الجانبية
Defaults|الإعدادات الأصلية
Done|تم
Ground|الأرضي
First|الأول
Roof|السطح
All rooms|الغرف
Light controls|التحكم بالإضاءة
Room lights|إضاءة الغرف
Close light controls|إغلاق الإضاءة
All on|تشغيل الكل
All off|إطفاء الكل
L switches the light where you stand.|اضغط L لتبديل الإضاءة في موقعك.
Left|يسار
Right|يمين
Forward|للأمام
Back|للخلف
Reset|إعادة
Route|المسار
W / S tilt|W / S للنظر
R level|R للتسوية
Shift faster|Shift للتسريع
↑ ↓ walk|↑ ↓ للمشي
← → turn|← → للدوران
A / D sidestep|A / D للتحرك جانبًا
Drag to look around|اسحب لتغيير اتجاه النظر
+ / − speed|+ / − السرعة
+ / − speed ·|+ / − السرعة ·
Loading the model. This view needs WebGL.|جارٍ تحميل المنزل. يتطلب العرض دعم WebGL.
Open the rendered tour|افتح جولة الصور
Hold an arrow to walk. Drag the scene to look around.|اضغط مطولًا على سهم للمشي واسحب المشهد لتغيير اتجاه النظر.
On|تعمل
Off|مطفأة
Here|هنا
Street entrance|مدخل الشارع
Guest entrance|مدخل الضيوف
Main entrance|المدخل الرئيسي
Courtyard olive|زيتونة المدخل
Family entrance|مدخل العائلة
Suite door|باب الجناح
Primary entry|مدخل الغرفة الرئيسية
Primary bed|السرير الرئيسي
Landing|بسطة الدرج
Gate & forecourt|البوابة والحوش
Side court|الحوش الجانبي
Majlis|المجلس
Guest WC|دورة مياه الضيوف
Guest wash|مغاسل الضيوف
Dining|غرفة الطعام
Front majlis|المجلس الأمامي
Kitchen|المطبخ
Rear WC|دورة المياه الخلفية
Rear garden|الحديقة الخلفية
Stairs|الدرج
Ground hall|ممر الدور الأرضي
Primary bedroom|غرفة النوم الرئيسية
Primary bath|حمام الغرفة الرئيسية
Shared bath|الحمام المشترك
Bedroom 2 bath|حمام غرفة النوم 2
First floor hall|ممر الدور الأول
Lounge|الصالة
Roof terrace|جلسة السطح
Landing bath|حمام بسطة الدرج
Laundry|غرفة الغسيل
Compact bath|الحمام الصغير
Rear room|الغرفة الخلفية
Coffee nook|ركن القهوة
Roof landing|بسطة السطح
Half landing|بسطة منتصف الدرج
Turn around the railing|التف حول الدرابزين
Ground ↔ First|الأرضي ↔ الأول
First ↔ Roof|الأول ↔ السطح
Turn toward the rear wall|اتجه نحو الجدار الخلفي
Enter the steps from the side|ادخل الدرج من الجانب
Stairs at rear left|الدرج في الخلف يسارًا
Left flight up, right flight down|اصعد من اليسار وانزل من اليمين
Through living room to terrace|اعبر الصالة للوصول إلى جلسة السطح
Terrace ahead|جلسة السطح أمامك
Ground floor|الدور الأرضي
First floor|الدور الأول
Roof floor|دور السطح
Upper roof|السطح العلوي
Walk in 3D ↗|تجول داخل المنزل ↗
Previous|السابق
Next|التالي
Open the image for full resolution|افتح الصورة بالدقة الكاملة
All heights provisional|الارتفاعات تقديرية
Choose view|اختر المشهد
Orthographic|إسقاط متعامد
Street at bottom|الشارع في الأسفل
Rear at top|الخلف في الأعلى
Exploded view|توزيع الأدوار
The frontage|الواجهة الأمامية
Along the row|امتداد الشارع
Lounge to passage|من الصالة إلى الممر
Primary doorway|باب الغرفة الرئيسية
Past the recess|بعد المدخل
Open terrace|جلسة السطح المفتوحة
`);
 const captions=["باب غرفة السائق مستقل عن بوابة المشاة.", "تفتح غرفة السائق على الشارع مباشرة.", "يفتح المدخل الرئيسي على المجلس الأمامي.", "تدخل الإضاءة الطبيعية إلى مجلس العائلة من فتحة السقف.", "من قائمة العرض في الجولة، اختر «ضبط حامل التلفزيون» لتغيير الارتفاع والدوران والإمالة.", "أصبحت غرفة النوم الخامسة صالة تطل على جلسة السطح.", "تقابل الكنبة التلفزيون وتتوسط الجلسة طاولتا القهوة.", "يقع مكتب الألعاب والشاشة بجوار المدخل.", "غرفة السائق بسقف مصمت ومدخل خاص من الشارع مباشرة.", "يفصل الباب المخفي بين المجلس الأمامي وغرفة الطعام.", "تنزلق الألواح إلى الجانبين لتفتح على غرفة الطعام.", "تتسع الطاولة لثمانية أشخاص ويبلغ طولها ٢٫٨٠ م.", "تواجه الجلسة جدار الجوز وتتوسطها طاولة رخامية مستديرة.", "تقع النافذة الطويلة على اليسار عند النظر إلى مدخل العائلة من الداخل.", "خزائن حتى السقف وثلاجة وفرن مدمج وموقد، وأبواب زجاجية تفتح على مستودع بفتحة سقف.", "غرفة نوم الحوش بسقف مصمت وحمام خاص.", "يفتح هذا الحمام مباشرة على غرفة نوم الحوش.", "يؤدي الباب الجانبي من المستودع إلى غرفة نوم الحوش.", "تحولت غرفة النوم الثالثة إلى غرفة ملابس بخزائن مضاءة وتسريحة ومرآة بطول الجسم.", "يفتح الباب على مدخل قصير. يحجب الجدار الجانبي جزءًا من السرير عند الدخول.", "بعد خطوة من المدخل تظهر مساحة النوم كاملة. تطل النافذة على الشارع.", "تُظهر هذه الزاوية مسند السرير والطاولتين الجانبيتين. أبعاد السرير المقترح 1.80 × 2.00 م.", "تقع المقاعد المنفصلة يمينًا. تأكد من الحافة المتدرجة والميول والمصارف قبل قياس البلاط."];
 function translate(s){
  const t=s.trim().replace(/\s+/g,' ');
  if(dictionary.has(t))return dictionary.get(t);
  if(!/[a-z]/i.test(t))return t;
  if(/^\d{2} [A-Z][a-z]/.test(t))return t.slice(0,2)+' · '+translate(t.slice(3));
  if(/^[G1R] · /.test(t))return ({G:'الأرضي',1:'الأول',R:'السطح'})[t[0]]+' · '+translate(t.slice(4));
  if(/^X [0-9]/.test(t)&&t.includes(' / Y ')&&!t.includes(' · '))return '\u2066'+t.replace(/ m$/,' م')+'\u2069';
  for(const sep of [' · ',' • ',' / '])if(t.includes(sep))return t.split(sep).map(translate).join(sep);
  if(/^(Switch )?.+ lights?$/.test(t))return (t.startsWith('Switch ')?'تبديل إضاءة ':'إضاءة ')+translate(t.replace(/^Switch /,'').replace(/ lights?$/,''));
  return t.replace(/^Bedroom (\d+)$/,'غرفة النوم $1').replace(/^Walking speed (.+)/,'سرعة المشي $1')
   .replace(/ normal speed$/,' السرعة العادية').replace(/^(\d+) of (\d+) on$/,'المضاء $1 من $2')
   .replace(/^Eye height /,'ارتفاع العين ').replace(/ m high$/,' م ارتفاعًا').replace(/ mm$/,' مم').replace(/ m$/,' م')
;
 }
 const root=document.documentElement,query=new URLSearchParams(location.search);
 let saved;
 try{saved=localStorage.getItem('b03.language')}catch{}
 let language=query.get('lang')||root.dataset.start||saved||(navigator.language.startsWith('ar')?'ar':'en');
 const values=new WeakMap(),attrs=['aria-label','title','alt','aria-valuetext'];
 function localize(node,key,raw){
  if(!raw||!raw.trim())return;
  const memo=values.get(node)||{};
  const last=memo[key],source=last?.rendered===raw?last.source:raw;
  if(!last&&!/[A-Za-z]/.test(source))return;
  const rendered=language==='ar'?source.replace(/\S[\s\S]*\S|\S/,translate):source;
  memo[key]={source,rendered};values.set(node,memo);
  if(rendered===raw)return;
  if(key==='text')node.data=rendered;else node.setAttribute(key,rendered);
 }
 function visit(n){
  if(n.nodeType===3){if(!n.parentElement?.matches('script,style,[data-language]'))localize(n,'text',n.data);return}
  if(n.nodeType!==1||n.matches('style,script,svg,[data-language],noscript'))return;
  for(const a of attrs)if(n.hasAttribute(a))localize(n,a,n.getAttribute(a));
  for(const child of n.childNodes)visit(child);
 }
 const changes=new MutationObserver(records=>{
  if(language!=='ar')return;
  for(const m of records){
   if(m.type==='attributes')localize(m.target,m.attributeName,m.target.getAttribute(m.attributeName));
   else if(m.type==='characterData')visit(m.target);
   else for(const n of m.addedNodes)visit(n);
  }
 });
 function select(lang,remember=false){
  language=lang==='ar'?'ar':'en';
  const ar=language==='ar';
  changes.disconnect();
  root.lang=language;root.dir=ar?'rtl':'ltr';
  if(remember){
   try{localStorage.setItem('b03.language',language)}catch{}
   if(location.protocol!=='file:'){
    const u=new URL(location.href);u.searchParams.set('lang',language);history.replaceState(null,'',u);
   }
  }
  for(const b of document.querySelectorAll('[data-language]')){
   b.textContent=ar?'English':'العربية';b.lang=ar?'en':'ar';b.dir=ar?'ltr':'rtl';
   b.onclick=()=>select(ar?'en':'ar',true);
  }
  for(const a of document.querySelectorAll('a[href]')){
   const url=new URL(a.href);
   if(/\/(Tour|index)\.html$/i.test(url.pathname)){
    url.searchParams.set('lang',language);
    a.setAttribute('href',url.pathname.split('/').pop()+url.search+url.hash);
   }
  }
  visit(root);
  if(ar)changes.observe(root,{childList:true,subtree:true,characterData:true,attributes:true,attributeFilter:attrs});
  dispatchEvent(new CustomEvent('houselanguage'));
 }
 root.dir=language==='ar'?'rtl':'ltr';root.lang=language;
 addEventListener('DOMContentLoaded',()=>select(language));
 return {get arabic(){return language==='ar'},t:s=>language==='ar'?translate(s):s,
  tour:items=>items.forEach((v,i)=>dictionary.set(v.t,captions[i]))};
})();