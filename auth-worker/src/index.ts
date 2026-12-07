import {handleRequest,sweepUnusedMedia,type RuntimeEnv} from './service.ts';
import {tick} from './sve/engine.ts';
export default {
  fetch:(request:Request,env:RuntimeEnv)=>handleRequest(request,env),
  scheduled:(_event:ScheduledEvent,env:RuntimeEnv,ctx:ExecutionContext)=>ctx.waitUntil(Promise.all([sweepUnusedMedia(env),tick(env)]))
};
