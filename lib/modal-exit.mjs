// Native modal inertness must never depend solely on an animation promise.
export function waitForModalExit(animation,finish,{timeout=320,schedule=setTimeout,cancel=clearTimeout}={}) {
    let active=true;
    const complete=()=>{
        if(!active)return;
        active=false;
        cancel(timer);
        finish();
    };
    const timer=schedule(complete,timeout);
    void Promise.resolve(animation).then(complete,complete);
    return()=>{active=false;cancel(timer);};
}

export function releaseSheetGesture(gesture,present,snapBack) {
    if(!gesture.current)return false;
    gesture.current=null;
    if(present)snapBack();
    return true;
}
