// At most one Blender request is running; keep only the most recent waiting target.
export function latestQueue(currentRevision, request, settle) {
  let sequence=0, queued=null, running=false
  async function drain(){
    if(running)return
    running=true
    try{
      while(queued){
        const job=queued
        queued=null
        try{
          const result=await request(job)
          if(job.sequence===sequence&&job.revision===currentRevision()&&
             result.sequence===job.sequence&&result.revision===job.revision)settle(result)
        }catch(error){
          if(job.sequence===sequence&&job.revision===currentRevision())settle(null,error)
        }
      }
    }finally{running=false}
  }
  return {
    submit(payload){queued={...payload,revision:currentRevision(),sequence:++sequence};void drain()},
    invalidate(){sequence++;queued=null}
  }
}

export function frameQueue(currentRevision,request,settle){
  const q=latestQueue(currentRevision,request,settle)
  return {submit:(frame,object)=>q.submit({frame,object}),invalidate:q.invalidate}
}
