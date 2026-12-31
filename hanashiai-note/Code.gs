function doGet(e) {
  const origin = PropertiesService.getScriptProperties().getProperty('FRONTEND_ORIGIN');
  if (!origin || !/^https:\/\/[a-z0-9.-]+$/.test(origin)) throw new Error('FRONTEND_ORIGINを設定してください');
  const channel = String((e.parameter || {}).channel || '');
  if (!/^[a-zA-Z0-9-]{16,80}$/.test(channel)) return HtmlService.createHtmlOutput('はなしあいノート側から接続してください。');
  const html = '<script>const origin='+JSON.stringify(origin)+',channel='+JSON.stringify(channel)+';window.addEventListener("message",e=>{if(e.origin!==origin||e.source!==window.top||!e.data||e.data.channel!==channel)return;const m=e.data;google.script.run.withSuccessHandler(result=>window.top.postMessage({channel,id:m.id,ok:true,result},origin)).withFailureHandler(error=>window.top.postMessage({channel,id:m.id,ok:false,error:error.message},origin)).handleRequest(m)});window.top.postMessage({channel,kind:"ready"},origin);<\/script>';
  return HtmlService.createHtmlOutput(html).setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL);
}
function teacher_(key) {
 const expected=PropertiesService.getScriptProperties().getProperty('TEACHER_KEY');
 if(!expected || expected.length<16 || typeof key!=='string' || key!==expected) throw new Error('先生用キーが違います。');
}
function root_(){const props=PropertiesService.getScriptProperties();let id=props.getProperty('FOLDER_ID');if(id)return DriveApp.getFolderById(id);const folder=DriveApp.createFolder('はなしあいノート');props.setProperty('FOLDER_ID',folder.getId());return folder;}
function room_(code){if(!/^[a-f0-9]{16}$/.test(String(code)))throw new Error('部屋のコードを確認してください。');const it=root_().getFilesByName('room-'+code+'.json');if(!it.hasNext())throw new Error('部屋が見つかりません。');const file=it.next();return {file,data:JSON.parse(file.getBlob().getDataAsString())};}
function handleRequest(m){
 if(!m || !['create','submit','list','close'].includes(m.action))throw new Error('操作が無効です。');
 if(m.action!=='submit')teacher_(m.key);
 const lock=LockService.getScriptLock();lock.waitLock(20000);
 try{
 if(m.action==='create'){
 const count=Number(m.count),title=String(m.title||'').trim();if(!Number.isInteger(count)||count<1||count>12||!title||title.length>80)throw new Error('授業名とグループ数を確認してください。');
 const room=Utilities.getUuid().replace(/-/g,'').slice(0,16);const folder=root_().createFolder(Utilities.formatDate(new Date(),'Asia/Tokyo','yyyy-MM-dd')+' '+title+' '+room);const data={room,title,count,folderId:folder.getId(),closed:false};root_().createFile('room-'+room+'.json',JSON.stringify(data),MimeType.PLAIN_TEXT);return {room};
 }
 const obj=room_(m.room),r=obj.data,folder=DriveApp.getFolderById(r.folderId);
 if(m.action==='close'){r.closed=true;obj.file.setContent(JSON.stringify(r));return {closed:true};}
 if(m.action==='submit'){
 const group=Number(m.group),text=String(m.text||''),id=String(m.submissionId||'');if(!Number.isInteger(group)||group<1||group>r.count||!text.trim()||text.length>100000||!/^[a-zA-Z0-9-]{16,80}$/.test(id))throw new Error('班番号・本文を確認してください。');
 const name='submission-'+group+'-'+id+'.json',existing=folder.getFilesByName(name);if(existing.hasNext()){const old=JSON.parse(existing.next().getBlob().getDataAsString());return {time:old.time};}
 if(r.closed)throw new Error('この部屋は受付を終了しました。');
 const time=Utilities.formatDate(new Date(),'Asia/Tokyo','yyyy-MM-dd HH:mm:ss'),data={group,text,time,id};folder.createFile(name,JSON.stringify(data),MimeType.PLAIN_TEXT);folder.createFile(group+'班 '+time.replace(/:/g,'-')+' '+id.slice(0,8)+'.txt',text,MimeType.PLAIN_TEXT);return {time};
 }
 const it=folder.getFiles(),submissions=[];while(it.hasNext()){const file=it.next();if(/^submission-/.test(file.getName()))submissions.push(JSON.parse(file.getBlob().getDataAsString()));}submissions.sort((a,b)=>a.group-b.group||a.time.localeCompare(b.time));return {title:r.title,count:r.count,closed:r.closed,submissions};
 }finally{lock.releaseLock();}
}
