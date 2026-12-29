// Short in-memory URLs prevent large, repeated image attributes in complex scenes.
if(typeof URL!=='undefined'&&typeof atob==='function'&&URL.createObjectURL){
 for(const [key,value] of Object.entries(A)){
  if(!value.startsWith('data:image/'))continue
  const [header,data]=value.split(',')
  const bytes=Uint8Array.from(atob(data),c=>c.charCodeAt(0))
  A[key]=URL.createObjectURL(new Blob([bytes],{type:header.slice(5,-7)}))
 }
}
