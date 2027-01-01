import {handleRequest,sweepUnusedMedia,type RuntimeEnv} from './service.ts';
export default {
  fetch:(request:Request,env:RuntimeEnv)=>handleRequest(request,env),
  scheduled:(_event:ScheduledEvent,env:RuntimeEnv,ctx:ExecutionContext)=>ctx.waitUntil(sweepUnusedMedia(env))
};
