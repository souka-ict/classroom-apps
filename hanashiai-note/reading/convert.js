let grade=1, tokenizer, loading, gradeReady=false;
const hira=s=>s.replace(/[ァ-ヶ]/g,c=>String.fromCharCode(c.charCodeAt(0)-96));
const han=c=>/\p{Script=Han}/u.test(c);
function prepare(){
 if(tokenizer)return Promise.resolve();
 if(!loading)loading=new Promise((resolve,reject)=>{
  kuromoji.builder({dicPath:'reading/dict/'}).build((error,t)=>{
   if(error||!t)reject(error);
   else{tokenizer=t;resolve()}
  })
 }).finally(()=>loading=null);
 return loading
}
// Retain learned characters only if their portion of the reading can be aligned.
function align(chars,reading,known){
 if(chars.length>15)return null;
 const memo=new Map();
 function walk(i,j){
  if(i===chars.length)return j===reading.length?'':null;
  const key=i+':'+j;
  if(memo.has(key))return memo.get(key);
  const c=chars[i];
  const candidates=han(c)?[...(readings[c]||[])]:[hira(c)];
  if(c==='達')candidates.push('だち');
  if(i>0&&han(c)){
   const plain='かきくけこさしすせそたちつてとはひふへほ',voiced='がぎぐげござじずぜぞだぢづでどばびぶべぼ';
   for(const sound of candidates.slice()){const n=plain.indexOf(sound[0]);if(n>=0)candidates.push(voiced[n]+sound.slice(1))}
  }
  for(const sound of candidates){
   if(!reading.startsWith(sound,j))continue;
   const rest=walk(i+1,j+sound.length);
   if(rest!==null)return (known.has(c)||!han(c)?c:sound)+rest;
  }
  memo.set(key,null);return null
 }
 return walk(0,0)
}
function forGrade(text,level){
 const known=new Set(schoolKanji.slice(0,level-1).join(''));
 if(!han(text))return text;
 return tokenizer.tokenize(text).map(t=>{
  const word=t.surface_form,chars=Array.from(word);
  if(chars.every(c=>!han(c)||known.has(c)))return word;
  if(t.reading&&t.reading!=='*'&&!han(t.reading)){
   const reading=hira(t.reading);
   return align(chars,reading,known)??reading
  }
  return chars.map(c=>!han(c)||known.has(c)?c:(readings[c]?.[0]||c)).join('')
 }).join('')
}
