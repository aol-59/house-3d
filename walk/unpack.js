// Only same-site baked geometry is requested. No credentials or external resources.
async function download(file, size, id) {
 if(!/^walk\/geometry-\d+\.bin\?v=[a-f0-9]+$/.test(file))throw Error('Unexpected asset');
 return new Promise((resolve,reject)=>{
  const request=new XMLHttpRequest();
  request.open('GET',file.slice('walk/'.length));
  request.responseType='blob';
  request.onprogress=e=>postMessage({id,loaded:e.loaded});
  request.onerror=request.onabort=()=>reject(Error('Model unavailable'));
  request.onload=()=>request.status===200 && request.response.size===size
   ?resolve(request.response):reject(Error('Incomplete model'));
  request.send();
 });
}
async function unpack({file,size,rows,blob:early},id) {
 const blob=early?.size===size?early:await download(file,size,id).catch(()=>download(file,size,id));
 const stream=blob.stream().pipeThrough(new DecompressionStream('gzip'));
 const source=new Uint8Array(await new Response(stream).arrayBuffer());
 let offset=0;
 function take(n){
  const part=source.slice(offset,offset+n);offset+=n;return part;
 }
 // Restore separate byte lanes and reverse the per-column differences.
 function lanes(n,width){
  const data=new Uint8Array(n*width);
  for(let k=0;k<width;k++)for(let j=k;j<data.length;j+=width)data[j]=source[offset++];
  return data;
 }
 const meshes=rows.map(([key,color,count,total,uv,order,runs])=>{
  const v=lanes(count,16);
  for(let j=16;j<v.length;j++)v[j]+=v[j-16];
  const Index=count>65535?Uint32Array:Uint16Array;
  const ib=lanes(total/3,3*Index.BYTES_PER_ELEMENT),indices=new Index(ib.buffer);
  for(let j=3;j<indices.length;j++)indices[j]+=indices[j-3];
  return [key,color,v,ib,take(count*3),take(count*6),uv?take(count*4):null,order,runs?new Uint32Array(take(runs*8).buffer):null];
 });
 if(offset!==source.length)throw Error('Unexpected geometry length');
 const transfers=meshes.flatMap(row=>row.slice(2).filter(ArrayBuffer.isView).map(data=>data.buffer));
 postMessage({id,meshes},transfers);
}
onmessage=({data})=>Promise.all(data.map(unpack)).catch(()=>postMessage({failed:true}));
