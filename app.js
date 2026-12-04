'use strict';
const $ = s => document.querySelector(s);
const KEY = 'dds2-field-guide-v1';
const ALL = CHAPTERS.flatMap(c=>c.steps);
const ids = new Set(ALL.map(s=>s.id));
const readinessIds=new Set(Object.entries(GATES).flatMap(([key,rows])=>rows.map((_,i)=>key+':'+i)));
const blank = ()=>({done:[],saved:[],ready:[],notes:{},chapter:'landing',benita:'benita',final:'cartel',spoilers:false,includeCompanion:false});
let state=blank(),storageOK=true;
function sanitize(raw){
 const next=blank(); if(!raw||typeof raw!=='object')throw Error('Неверный формат файла');
 for(const field of ['done','saved'])if(Array.isArray(raw[field]))next[field]=[...new Set(raw[field].filter(x=>typeof x==='string'&&ids.has(x)))];
 if(raw.notes&&typeof raw.notes==='object')for(const c of CHAPTERS)if(typeof raw.notes[c.id]==='string')next.notes[c.id]=raw.notes[c.id].slice(0,20000);
 if(CHAPTERS.some(c=>c.id===raw.chapter))next.chapter=raw.chapter;
 if(['benita','rabin'].includes(raw.benita))next.benita=raw.benita;
 if(['cartel','cia'].includes(raw.final))next.final=raw.final;
 if(Array.isArray(raw.ready))next.ready=[...new Set(raw.ready.filter(x=>readinessIds.has(x)))];
 next.includeCompanion=raw.includeCompanion===true;
 next.spoilers=raw.spoilers===true;return next;
}
try{const raw=localStorage.getItem(KEY);if(raw)state=sanitize(JSON.parse(raw));}catch{storageOK=false;}
let current=CHAPTERS.findIndex(c=>c.id===state.chapter), query='',filter='all',toastTimer,printSnapshot=null;
const esc = v=>String(v).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const matchRoute=s=>!s.route||s.route===state.benita||s.route===state.final;
const selected=()=>ALL.filter(s=>matchRoute(s)&&(state.includeCompanion||!CHAPTERS[s.chapter].optional));
function persist(){state.chapter=CHAPTERS[current].id;try{localStorage.setItem(KEY,JSON.stringify(state));storageOK=true;}catch{storageOK=false;}updateStorage();}
function updateStorage(){const el=$('#save-status');if(el)el.textContent=storageOK?'Сохраняется в этом браузере':'Автосохранение недоступно — скачайте прогресс';}
function toast(message){$('#toast').textContent=message;$('#toast').classList.add('visible');clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('#toast').classList.remove('visible'),3200);}
function sourceLink(key){const s=SOURCES[key];return `<a href="${s[1]}" target="_blank" rel="noopener noreferrer">${esc(s[0])}</a>`;}
function countChapter(c){const list=c.steps.filter(matchRoute);return [list.filter(s=>state.done.includes(s.id)).length,list.length];}
function renderNavigation(){
 const list=selected(),done=list.filter(s=>state.done.includes(s.id)).length,pct=Math.round(done/list.length*100);
 $('#progress-pct').innerHTML=pct+'<span>%</span>';$('#progress-count').textContent=`${done} / ${list.length} шагов`;
 $('#progress-bar').style.width=pct+'%';$('#step-total').textContent=ALL.length;$('#chapter-total').textContent=CHAPTERS.length;
 $('#progress-label').textContent=state.includeCompanion?'МАРШРУТ И СПРАВОЧНИК':'ПРОГРЕСС МАРШРУТА';
 const extra=ALL.filter(s=>matchRoute(s)&&CHAPTERS[s.chapter].optional);
 $('#extra-progress').textContent=`Дополнительные разделы: ${extra.filter(s=>state.done.includes(s.id)).length} / ${extra.length}`;
 $('#chapters').innerHTML=CHAPTERS.map((c,i)=>{const [d,t]=countChapter(c);return `${i===0?'<div class="chapter-group">ОСНОВНОЙ МАРШРУТ</div>':i===9?'<div class="chapter-group">СПРАВОЧНИК И ПАМЯТКИ</div>':''}<button class="chapter-link ${i===current?'active':''}" data-chapter="${i}" ${i===current?'aria-current="step"':''}><span>${c.optional?'•':String(i+1).padStart(2,'0')}</span><span>${esc(c.title)}</span><small>${d}/${t}</small></button>`;}).join('');
 $('#route-rail').innerHTML=CHAPTERS.filter(c=>!c.optional).map(c=>{const i=CHAPTERS.indexOf(c),[d,t]=countChapter(c);return `<button class="route-node ${i===current?'active':''} ${d===t?'complete':''}" data-chapter="${i}" ${i===current?'aria-current="step"':''}><span class="node-num">${d===t?'✓':String(i+1).padStart(2,'0')}</span><span class="node-title">${esc(c.title)}</span><span class="node-place">${esc(c.place)}</span></button>`;}).join('');
 updateStorage();
}
function header(c,i){const[d,t]=countChapter(c);return `<div class="chapter-header"><div class="chapter-topline"><div class="eyebrow">${c.optional?'СПРАВОЧНИК':'ГЛАВА '+String(i+1).padStart(2,'0')} / ${esc(c.place.toUpperCase())}</div><span class="tag">${c.optional?'Можно читать отдельно':i===0?'Начните здесь':c.spoiler?'Есть сюжетные спойлеры':'Основной маршрут'}</span></div><h2>${esc(c.title)}</h2><p>${esc(c.short)}</p><div class="chapter-stats"><span>${t} шагов</span><span>${d} выполнено</span><span>${c.optional&&!state.includeCompanion?'Не входит в основной процент':i===5?'Сторона: '+(state.benita==='benita'?'Бенита':'Рамон'):i===7||i===8?'Финальная ветка: '+(state.final==='cartel'?'картель':'ЦРУ'):'Пошаговое прохождение'}</span></div><div class="briefing"><b>ВАША ЦЕЛЬ</b>${esc(c.goal)}<br><b style="margin-top:9px">ПЕРЕД ВЫХОДОМ</b>${esc(c.prep)}</div></div>`;}
function stepHTML(s,index,open=false){
 const marked=state.saved.includes(s.id),done=state.done.includes(s.id);
 return `<details class="step-card ${done?'done':''}" id="${s.id}" ${open?'open':''}>
 <summary><input class="step-check" type="checkbox" data-done="${s.id}" ${done?'checked':''} aria-label="Выполнено: ${esc(s.title)}">
 <span class="step-number">${String(index+1).padStart(2,'0')}</span><span class="step-title">${esc(s.title)}${s.isNew?'<span class="new-tag">ДОБАВЛЕНО</span>':''}${s.type==='side'?'<span class="type-tag">ПАМЯТКА / ПОБОЧНОЕ</span>':''}</span>
 <button class="bookmark" data-bookmark="${s.id}" aria-pressed="${marked}" aria-label="${marked?'Удалить из закладок':'Добавить в закладки'}: ${esc(s.title)}"><svg width="15" height="19" viewBox="0 0 16 20" fill="${marked?'currentColor':'none'}" aria-hidden="true"><path d="M3 2h10v16l-5-3-5 3V2Z" stroke="currentColor" stroke-width="1.5"/></svg></button></summary>
 <div class="step-content">${s.needs||s.take?`<div class="step-prep">${s.needs?`<p><b>До этого:</b> ${esc(s.needs)}</p>`:''}${s.take?`<p><b>Подготовьте:</b> ${esc(s.take)}</p>`:''}</div>`:''}
 <p>${esc(s.action)}</p>${s.walk?`<div class="walkthrough"><b>ДЕЙСТВУЙТЕ ПО ПОРЯДКУ</b><ol>${s.walk.map(x=>'<li>'+esc(x)+'</li>').join('')}</ol></div>`:''}
 <div class="checkline"><b>КАК ПОНЯТЬ, ЧТО ГОТОВО</b>${esc(s.check)}</div><p class="step-hint"><b>Если не получается:</b> ${esc(s.hint)}</p>
 ${s.source?`<div class="step-source">Основа уточнения: ${sourceLink(s.source)}</div>`:''}
 <div class="step-footer"><span>${esc(CHAPTERS[s.chapter].place)}${s.route?' · выбранная ветка':''}</span><button data-copy="${s.id}">Ссылка на шаг</button></div></div></details>`;
}
function gateHTML(c){if(!GATES[c.id])return '';return `<div class="readiness"><div class="eyebrow">ПРОВЕРКА ПЕРЕД СЛЕДУЮЩИМ ЭТАПОМ</div><p>Проверьте состояние игры. Это личная памятка; отметки не блокируют навигацию.</p>${GATES[c.id].map((x,i)=>`<label><input type="checkbox" data-ready="${c.id}:${i}" ${state.ready.includes(c.id+':'+i)?'checked':''}>${esc(x)}</label>`).join('')}</div>`;}
function visible(s){return matchRoute(s)&&(filter==='all'||filter==='todo'&&!state.done.includes(s.id)||filter==='done'&&state.done.includes(s.id)||filter==='saved'&&state.saved.includes(s.id))&&(!query||[s.title,s.action,s.check,s.hint,...(s.walk||[]),s.needs||'',s.take||'',CHAPTERS[s.chapter].title,CHAPTERS[s.chapter].place].join(' ').toLocaleLowerCase('ru').replaceAll('ё','е').includes(query.toLocaleLowerCase('ru').replaceAll('ё','е')));}
function spoilerGate(){return `<div class="spoiler-gate"><div class="eyebrow">ДАЛЬШЕ — СЮЖЕТНЫЙ ВЫБОР</div><h3>Продолжим со спойлерами?</h3><p>Здесь раскрываются конфликт фракций, поздние задания и финал. Вы можете открыть их сейчас или вернуться, когда дойдёте до этой части игры.</p><button class="primary" id="reveal-spoilers">Показать сюжетные шаги</button></div>`;}
function renderContent(){
 const c=CHAPTERS[current],searching=!!query||filter==='saved';
 let list=(searching?ALL:c.steps).filter(visible);
 const hidden=list.filter(s=>CHAPTERS[s.chapter].spoiler&&!state.spoilers).length;
 if(searching)list=list.filter(s=>!CHAPTERS[s.chapter].spoiler||state.spoilers);
 let content=searching?`<div class="chapter-header"><div class="eyebrow">ПО ВСЕМ ГЛАВАМ И СПРАВОЧНИКУ</div><h2>${filter==='saved'&&!query?'Ваши закладки':'Результаты поиска'}</h2><p>Найдено: ${list.length}${hidden?` · скрыто со спойлерами: ${hidden}`:''}</p></div>`:header(c,current);
 if(c.spoiler&&!state.spoilers&&!searching){content+=spoilerGate();}
 else{
  content+=`<div class="step-tools"><span>${searching?'По всем главам':filter==='all'?'Отмечайте выполненное — прогресс сохранится':'Применён фильтр: '+$('#filter').selectedOptions[0].textContent}</span><div><button id="expand-all">Раскрыть всё</button> · <button id="collapse-all">Свернуть</button></div></div>`;
  if(list.length)content+=list.map((s,i)=>stepHTML(s,CHAPTERS[s.chapter].steps.filter(matchRoute).findIndex(a=>a.id===s.id),!searching&&filter==='all'&&i===0)).join('');
  else content+=`<div class="empty"><h3>${query?'Совпадений пока нет':filter==='saved'?'В этой главе нет закладок':filter==='todo'?'Все шаги главы отмечены':'Нет подходящих шагов'}</h3><p>${query?'Попробуйте имя персонажа, район или короткое слово.':'Можно сменить фильтр или выбрать следующую главу.'}</p><button class="secondary small" id="clear-filters">Сбросить поиск и фильтр</button></div>`;
  if(searching&&hidden)content+=spoilerGate();
 }
 if(!searching&&(!c.spoiler||state.spoilers))content+=gateHTML(c);
 if(!searching)content+=`<div class="chapter-sources"><span>Основа главы:</span>${c.source.map(sourceLink).join('')}</div>`;
 $('#chapter-body').innerHTML=content;
 $('#chapter-navigation').innerHTML=searching?'':`${current>0?`<button data-chapter="${current-1}">Предыдущая глава</button>`:''}${current<CHAPTERS.length-1?`<button data-chapter="${current+1}">Следующая глава</button>`:`<button id="finish-check">Проверить оставшиеся шаги</button>`}`;
 $('#chapter-notes').value=state.notes[c.id]||'';
}
function render(){renderNavigation();renderContent();}
function setChapter(index,scroll=true,stepId){
 if(index<0||index>=CHAPTERS.length)return;
 current=index;query='';filter='all';$('#search').value='';$('#filter').value='all';persist();render();
 const hash=stepId||CHAPTERS[current].id;history.replaceState(null,'','#'+hash);
 if(scroll){const target=stepId?document.getElementById(stepId):$('#guide');if(target){if(stepId&&target.tagName==='DETAILS')target.open=true;target.scrollIntoView({behavior:'instant',block:'start'});}}
}
function resume(){const next=selected().find(s=>!state.done.includes(s.id));if(next)setChapter(next.chapter,true,next.id);else{toast('Все шаги выбранного маршрута отмечены.');setChapter(current);}}
function openDialog(kind){
 let html='';
 if(kind==='sources')html=`<h2>Источники и проверка фактов</h2><p>Это авторское руководство по основной истории DDS2. Проверка открытых источников: <b>4 декабря 2026 года</b>. Это не дата тестирования всех заданий на последнем патче.</p><p>Порядок сюжета сверялся по главам прохождения и каталогу заданий. Часть справочника извлечена из игровых файлов: записи TEMP и тестовые задачи не доказывают, что контент доступен в обычной игре. Старые руководства использованы для ориентиров; актуальные цены и числа берите из журнала.</p><p>Сообщения Steam о концовках — свидетельства игроков, а не официальная документация. Конкретный пробел: финальное поручение ЦРУ подтверждено каталогом, но его точные действия для актуальной версии здесь не проверены.</p><div class="source-list">${Object.keys(SOURCES).map(sourceLink).join('')}</div><p>Основная иллюстрация — официальный library hero из Steam. Страница не связана с разработчиком и издателем.</p>`;
 if(kind==='scope')html=`<h2>Что покрывает этот гайд</h2><p>Маршрут по основной истории: старт, развитие сети, материк, фракционные выборы, город, контейнерные поставки и финал. Дополнительно — основные механики и частые проблемы.</p><p><b>Это не проверенный каталог каждого задания на всех платформах.</b> Все достижения, каждое побочное поручение, случайные события, все альтернативные исходы и Casino DLC не включены. Ветвь ЦРУ имеет прямо отмеченный пробел в деталях последнего поручения.</p><p>Ориентир — PC. На консолях могут отличаться управление, патчи и ошибки. Названия даны также на английском, чтобы их было проще сопоставить с вашей картой.</p><p>Шаги, помеченные как памятка/побочное, можно выполнять параллельно. Процент показывает завершение выбранного маршрута этой страницы; с игровым сохранением сайт не соединён.</p><p>Местные отметки, настройки и заметки хранятся в браузере. Для переноса используйте файл прогресса. Очистка данных браузера удалит локальные отметки.</p><button class="primary" id="scope-settings">Настроить свой маршрут</button>`;
 if(kind==='settings')html=`<h2>Ваш путь по Isla Sombra</h2><p>Выбор здесь меняет отображаемые шаги. В самой игре решения принимаются отдельно. Отметки скрытой ветки сохранятся, но не войдут в её альтернативный маршрут.</p><form id="settings-form"><div class="setting-row"><label>Спойлеры поздних глав</label><small>Разрешить показ сюжетных развилок и концовки.</small><div class="setting-options"><label><input type="checkbox" name="spoilers" ${state.spoilers?'checked':''}>Показывать спойлеры</label></div></div><div class="setting-row"><label>Сторона западного конфликта</label><small>Рекомендуемый маршрут страницы — Бенита. Это редакционный выбор для понятного сопровождения, а не доказательство лучшей награды.</small><div class="setting-options"><label><input type="radio" name="benita" value="benita" ${state.benita==='benita'?'checked':''}>Бенита</label><label><input type="radio" name="benita" value="rabin" ${state.benita==='rabin'?'checked':''}>Рамон</label></div></div><div class="setting-row"><label>Финальная сторона</label><small>Картель описан подробнее. Для ЦРУ отмечены ограничения источников.</small><div class="setting-options"><label><input type="radio" name="final" value="cartel" ${state.final==='cartel'?'checked':''}>Мексиканский картель</label><label><input type="radio" name="final" value="cia" ${state.final==='cia'?'checked':''}>ЦРУ</label></div></div><div class="modal-actions"><button class="primary" type="submit">Сохранить маршрут</button><button type="button" class="danger" id="reset-progress">Сбросить весь прогресс</button></div></form><div class="sidebar-bottom mobile-data"><button id="modal-export">Скачать файл прогресса</button><button id="modal-import">Загрузить файл прогресса</button><button id="modal-print">Распечатать весь маршрут</button></div>`;
 if(kind==='scope')html=`<h2>Что изменилось в редакции 2</h2><p>Теперь здесь ${CHAPTERS.length} разделов и ${ALL.length} шагов с альтернативами. Добавлены ремонт лодки, DIY-стол, первое поручение Джамала, поиск Slavek, проверка снабжения и нюансы новых технологий. В ${ALL.filter(s=>s.walk).length} ключевых шагах есть отдельная последовательность действий.</p><p>Самостоятельные разделы: особые клиенты, трудовой лагерь, оснащение базы, кооператив и повседневное управление. Каталог контактов, словарь, диагностика и калькулятор резерва помогают быстро вернуться к нужной теме.</p><p>Старые идентификаторы шагов сохранены: ваши отметки и закладки не должны теряться. Добавление новых шагов может уменьшить процент завершения. Основной процент по умолчанию не включает справочные главы; их можно добавить в настройках.</p><p><b>Границы остаются:</b> это маршрут базовой игры и расширенный практический справочник, а не проверенное прохождение каждого задания на всех платформах. Casino DLC и все достижения не включены. Точные действия последнего поручения ЦРУ по-прежнему не подтверждены надёжным подробным источником.</p><p>Актуальные цены и числа сверяйте в своём журнале. Старые советы про персонал сопоставлены с обновлением технологий от 28.02.2025. Проверка источников — 04.12.2026, без заявления о тестировании всего сюжета на последнем патче.</p><button class="primary" id="scope-settings">Настроить свой маршрут</button>`;
 $('#modal-body').innerHTML=html;
 if(kind==='settings')$('#settings-form').insertAdjacentHTML('afterbegin',`<div class="setting-row"><label>Что входит в процент завершения</label><small>Памятки доступны всегда. Эта настройка включает их в общий процент и кнопку продолжения.</small><div class="setting-options"><label><input type="checkbox" name="includeCompanion" ${state.includeCompanion?'checked':''}>Учитывать дополнительные разделы</label></div></div>`);
 if(!$('#modal').open)$('#modal').showModal();
 $('#modal').scrollTop=0;
}
function download(){const payload=JSON.stringify({format:'dds2-field-guide',version:1,exportedAt:new Date().toISOString(),state},null,2);const blob=new Blob([payload],{type:'application/json'});const url=URL.createObjectURL(blob);const a=document.createElement('a');a.href=url;a.download='dds2-progress.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),2000);toast('Прогресс сохранён в файл');}
async function copyStep(id){const url=new URL(location.href);url.hash=id;try{await navigator.clipboard.writeText(url.href);toast('Ссылка на шаг скопирована');}catch{openTextLink(url.href);}}
function openTextLink(url){$('#modal-body').innerHTML='<h2>Ссылка на шаг</h2><p>Выделите и скопируйте адрес:</p><input id="copy-link" style="width:100%;padding:12px;background:#111a18;color:#f1f0e5;border:1px solid #536244" readonly>';$('#copy-link').value=url;if(!$('#modal').open)$('#modal').showModal();$('#copy-link').select();}
function calc(){
 const raw=['required','owned','capacity','price'].map(id=>$('#calc-'+id).value);
 const values=raw.map(Number);
 const [need,owned,capacity,price]=values;
 const valid=raw.every(v=>v.trim()!=='')&&values.every(Number.isFinite)&&values.every(v=>v>=0&&v<=1e9)&&capacity>=1&&[need,owned,capacity].every(Number.isInteger);
 if(!valid){for(const id of ['remaining','trips','cost'])$('#calc-'+id).textContent='—';$('#calc-note').textContent='Введите целые количества от 0 до 1 000 000 000. Вместимость рейса — не меньше 1. Цена может быть дробной.';return;}
 const left=Math.max(0,need-owned),format=v=>new Intl.NumberFormat('ru-RU',{maximumFractionDigits:2}).format(v);
 $('#calc-remaining').innerHTML=format(left)+' <span>шт.</span>';$('#calc-trips').textContent=format(Math.ceil(left/capacity));$('#calc-cost').innerHTML=format(left*price)+' <span>B</span>';$('#calc-note').textContent='Считает только недостающие предметы. Не включает транспорт, комиссию и ежедневные расходы. Значения — ваши вводные, не требования квеста.';
}
function preparePrint(){if(printSnapshot!==null)return;printSnapshot=$('#chapter-body').innerHTML;$('#chapter-body').innerHTML=`<div class="print-intro" style="display:none"><h1>DDS2: выбранный маршрут</h1><p>Неофициальный гайд. Источники проверены 04.12.2026. Только базовая игра; не все побочные задания и достижения. Точные цены и количества сверяйте в игре. Детали последнего поручения ЦРУ не подтверждены.</p><p>Стороны: ${state.benita==='benita'?'Бенита':'Рамон'}, ${state.final==='cartel'?'картель':'ЦРУ'}.</p></div>`+CHAPTERS.map((c,i)=>header(c,i)+(c.spoiler&&!state.spoilers?'<p>Сюжетные шаги скрыты. Разрешите спойлеры в настройках для печати этой главы.</p>':c.steps.filter(matchRoute).map((s,si)=>stepHTML(s,si,true)).join(''))+`<div class="chapter-sources">${c.source.map(sourceLink).join(' · ')}</div>`).join('');}
function finishPrint(){if(printSnapshot===null)return;$('#chapter-body').innerHTML=printSnapshot;printSnapshot=null;}
function printGuide(){if($('#modal').open)$('#modal').close();preparePrint();window.print();setTimeout(finishPrint,1000);}
function jumpTo(id){const step=ALL.find(s=>s.id===id);if(!step)return;setChapter(step.chapter,true,id);}
function budget(){
 const raw=['cash','daily','days','restock'].map(id=>$('#budget-'+id).value),[cash,daily,days,restock]=raw.map(Number);
 const valid=raw.every(v=>v.trim()!=='')&&[cash,daily,days,restock].every(v=>Number.isFinite(v)&&v>=0&&v<=1e9)&&Number.isInteger(days)&&days<=3650;
 if(!valid){for(const id of ['reserve','free','gap'])$('#budget-'+id).textContent='—';$('#budget-note').textContent='Заполните все поля неотрицательными числами. Дни резерва — целое число от 0 до 3650.';return;}
 const reserve=daily*days,free=cash-reserve-restock,fmt=v=>new Intl.NumberFormat('ru-RU',{maximumFractionDigits:2}).format(v)+' B';
 $('#budget-reserve').textContent=fmt(reserve);$('#budget-free').textContent=fmt(Math.max(0,free));$('#budget-gap').textContent=fmt(Math.max(0,-free));
 $('#budget-note').textContent=free<0?'План превышает бюджет. Уменьшите закупку или накопите недостающую сумму. Wealth и наличные здесь не объединяются автоматически.':'Свободный остаток рассчитан после резерва и указанной закупки. Сюжетные платежи и прочие расходы добавьте в план отдельно.';
}
function renderDirectory(){
 const term=$('#directory-search').value.trim().toLocaleLowerCase('ru').replaceAll('ё','е');
 const rows=DIRECTORY.filter(row=>row.slice(0,3).join(' ').toLocaleLowerCase('ru').replaceAll('ё','е').includes(term));
 $('#directory-grid').innerHTML=rows.length?rows.map(r=>`<button class="directory-card" data-jump="${r[3]}"><span>${esc(r[0])}</span><strong>${esc(r[1])}</strong><p>${esc(r[2])}</p><small>Открыть нужный шаг</small></button>`).join(''):'<p class="empty">Контакт не найден. Попробуйте район или русское имя.</p>';
}
function renderDiagnostic(){const entry=DIAGNOSTICS[$('#diagnostic-select').value];$('#diagnostic-result').innerHTML=`<h3>${esc(entry.title)}</h3><ol>${entry.steps.map(x=>'<li>'+esc(x)+'</li>').join('')}</ol><button class="secondary" data-jump="${entry.link}">Открыть подробный шаг</button><p>Проверки не читают ваше сохранение. Отметьте результат после проверки в самой игре.</p>`;}
window.addEventListener('beforeprint',preparePrint);window.addEventListener('afterprint',finishPrint);
document.addEventListener('click',e=>{
 const jump=e.target.closest('[data-jump]');if(jump){jumpTo(jump.dataset.jump);return;}
 const chapter=e.target.closest('[data-chapter]');if(chapter){setChapter(Number(chapter.dataset.chapter));return;}
 const dlg=e.target.closest('[data-dialog]');if(dlg){openDialog(dlg.dataset.dialog);return;}
 const mark=e.target.closest('[data-bookmark]');if(mark){const id=mark.dataset.bookmark;state.saved=state.saved.includes(id)?state.saved.filter(s=>s!==id):[...state.saved,id];persist();const openIds=[...document.querySelectorAll('.step-card[open]')].map(x=>x.id);renderContent();openIds.forEach(id=>{const el=document.getElementById(id);if(el)el.open=true;});toast(state.saved.includes(id)?'Шаг добавлен в закладки':'Закладка удалена');return;}
 const copy=e.target.closest('[data-copy]');if(copy){copyStep(copy.dataset.copy);return;}
 const id=e.target.closest('button')?.id;
 if(['continue','resume','bottom-resume'].includes(id))resume();
 if(id==='start')setChapter(0);
 if(id==='settings'||id==='scope-settings')openDialog('settings');
 if(id==='close-modal')$('#modal').close();
 if(id==='reveal-spoilers'){state.spoilers=true;persist();renderContent();toast('Сюжетные шаги открыты');}
 if(id==='expand-all')document.querySelectorAll('.step-card').forEach(el=>el.open=true);
 if(id==='collapse-all')document.querySelectorAll('.step-card').forEach(el=>el.open=false);
 if(id==='clear-filters'){query='';filter='all';$('#search').value='';$('#filter').value='all';renderContent();}
 if(id==='finish-check'){filter='todo';$('#filter').value='todo';const next=selected().find(s=>!state.done.includes(s.id));if(next){setChapter(next.chapter);filter='todo';$('#filter').value='todo';renderContent();}else toast('Все шаги выбранного маршрута выполнены');}
 if(id==='export'||id==='modal-export')download();
 if(id==='import'||id==='modal-import')$('#import-file').click();
 if(id==='print'||id==='modal-print')printGuide();
 if(id==='reset-progress'){
  $('#modal-body').insertAdjacentHTML('beforeend',`<div class="reset-warning"><p>Будут удалены отметки, закладки и заметки в этом браузере. Скачайте прогресс, если хотите сохранить копию.</p><button class="danger" id="confirm-reset">Удалить весь локальный прогресс</button></div>`);$('#reset-progress').disabled=true;
 }
 if(id==='confirm-reset'){state=blank();current=0;query='';filter='all';$('#search').value='';$('#filter').value='all';persist();render();$('#modal').close();toast('Прогресс сброшен');}
});
document.addEventListener('change',e=>{
 if(e.target.matches('[data-ready]')){const id=e.target.dataset.ready;state.ready=state.ready.filter(x=>x!==id);if(e.target.checked)state.ready.push(id);persist();return;}
 if(e.target.matches('[data-done]')){const id=e.target.dataset.done;if(e.target.checked&&!state.done.includes(id))state.done.push(id);if(!e.target.checked)state.done=state.done.filter(x=>x!==id);e.target.closest('.step-card').classList.toggle('done',e.target.checked);persist();renderNavigation();if(filter!=='all')renderContent();else{const c=CHAPTERS[current];const stat=document.querySelector('.chapter-stats');if(stat)stat.children[1].textContent=countChapter(c)[0]+' выполнено';}}
});
$('#search').addEventListener('input',e=>{query=e.target.value.trim();renderContent();});
$('#filter').addEventListener('change',e=>{filter=e.target.value;renderContent();});
$('#chapter-notes').addEventListener('input',e=>{state.notes[CHAPTERS[current].id]=e.target.value.slice(0,20000);persist();});
$('#modal').addEventListener('click',e=>{if(e.target===$('#modal')){const r=e.target.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)e.target.close();}});
$('#modal').addEventListener('submit',e=>{if(e.target.id!=='settings-form')return;e.preventDefault();const f=new FormData(e.target);state.benita=f.get('benita');state.final=f.get('final');state.spoilers=f.has('spoilers');state.includeCompanion=f.has('includeCompanion');persist();render();$('#modal').close();toast('Маршрут обновлён');});
$('#import-file').addEventListener('change',async e=>{const file=e.target.files[0];if(!file)return;try{if(file.size>500000)throw Error('Файл слишком большой');const payload=JSON.parse(await file.text());if(payload.format!=='dds2-field-guide'||payload.version!==1)throw Error('Это не файл прогресса DDS2');const incoming=sanitize(payload.state);$('#modal-body').innerHTML=`<h2>Загрузить прогресс?</h2><p>Файл содержит ${incoming.done.length} отметок и ${incoming.saved.length} закладок. Импорт заменит текущие отметки и заметки. Для сохранения текущего варианта сначала скачайте его.</p><div class="modal-actions"><button class="primary" id="apply-import">Заменить прогресс из файла</button><button class="secondary" id="cancel-import">Отмена</button></div>`;if(!$('#modal').open)$('#modal').showModal();$('#apply-import').onclick=()=>{state=incoming;current=CHAPTERS.findIndex(c=>c.id===state.chapter);query='';filter='all';$('#search').value='';$('#filter').value='all';persist();render();$('#modal').close();toast('Прогресс загружен');};$('#cancel-import').onclick=()=>$('#modal').close();}catch(err){toast(err.message||'Не удалось прочитать файл');}e.target.value='';});
document.querySelectorAll('#tools .calc-inputs input').forEach(el=>el.addEventListener('input',calc));
document.querySelectorAll('.budget-section .calc-inputs input').forEach(el=>el.addEventListener('input',budget));
$('#directory-search').addEventListener('input',renderDirectory);
$('#diagnostic-select').addEventListener('change',renderDiagnostic);
document.addEventListener('keydown',e=>{if(e.key==='/'&&!['INPUT','TEXTAREA','SELECT'].includes(document.activeElement.tagName)&&!$('#modal').open){e.preventDefault();$('#search').focus();$('#guide').scrollIntoView({behavior:'instant'});}});
const icons=['⌕','☆','B','⌂','♧','≋','▣','⚗','⚙'];
$('#mechanics-grid').innerHTML=MECHANICS.map((m,i)=>`<details class="mechanic"><summary><span class="mechanic-icon" aria-hidden="true">${icons[i%icons.length]}</span><h3>${esc(m[0])}</h3></summary><p>${esc(m[1])}</p>${sourceLink(m[2])}</details>`).join('');
$('#faq-list').innerHTML=FAQ.map(f=>`<details><summary>${esc(f[0])}</summary><p>${esc(f[1])}</p></details>`).join('');
function fromHash(){let hash;try{hash=decodeURIComponent(location.hash.slice(1));}catch{return;}const chapter=CHAPTERS.findIndex(c=>c.id===hash);const step=ALL.find(s=>s.id===hash);if(chapter>=0){current=chapter;render();return;}if(step){current=step.chapter;if(step.route==='benita'||step.route==='rabin')state.benita=step.route;if(step.route==='cartel'||step.route==='cia')state.final=step.route;render();requestAnimationFrame(()=>{const el=document.getElementById(step.id);if(el){el.open=true;el.scrollIntoView();}else $('#guide').scrollIntoView();});}}
$('#special-clients-table').innerHTML=SPECIAL_REGIONS.map(r=>`<tr><th scope="row">${esc(r[0])}</th><td>${esc(r[1])}</td></tr>`).join('');
$('#special-source').innerHTML=sourceLink('special');
$('#glossary').innerHTML=GLOSSARY.map(r=>`<div><dt>${esc(r[0])}</dt><dd>${esc(r[1])}</dd></div>`).join('');
render();calc();budget();renderDirectory();renderDiagnostic();fromHash();window.addEventListener('hashchange',fromHash);
window.addEventListener('storage',e=>{if(e.key===KEY&&e.newValue){try{state=sanitize(JSON.parse(e.newValue));current=CHAPTERS.findIndex(c=>c.id===state.chapter);render();}catch{}}});
