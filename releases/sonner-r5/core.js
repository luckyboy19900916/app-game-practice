/* Sonner MIT full notice:
MIT License

Copyright (c) 2023 Emil Kowalski

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.

React MIT full notice:
MIT License

Copyright (c) Meta Platforms, Inc. and affiliates.

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.

*/
// Frozen module: core/jsx-runtime-Cx0BB4qO.js
const __rt=(()=>{
var e=Object.create,t=Object.defineProperty,n=Object.getOwnPropertyDescriptor,r=Object.getOwnPropertyNames,i=Object.getPrototypeOf,a=Object.prototype.hasOwnProperty,o=(e,t)=>()=>(t||(e((t={exports:{}}).exports,t),e=null),t.exports),s=(e,n)=>{let r={};for(var i in e)t(r,i,{get:e[i],enumerable:!0});return n||t(r,Symbol.toStringTag,{value:`Module`}),r},c=(e,i,o,s)=>{if(i&&typeof i==`object`||typeof i==`function`)for(var c=r(i),l=0,u=c.length,d;l<u;l++)d=c[l],!a.call(e,d)&&d!==o&&t(e,d,{get:(e=>i[e]).bind(null,d),enumerable:!(s=n(i,d))||s.enumerable});return e},l=(n,r,o)=>(o=n==null?{}:e(i(n)),c(r||!n||!n.__esModule||!a.call(n,`default`)?t(o,`default`,{value:n,enumerable:!0}):o,n)),u=o((e=>{var t=Symbol.for(`react.transitional.element`),n=Symbol.for(`react.fragment`);function r(e,n,r){var i=null;if(r!==void 0&&(i=``+r),n.key!==void 0&&(i=``+n.key),`key`in n)for(var a in r={},n)a!==`key`&&(r[a]=n[a]);else r=n;return n=r.ref,{$$typeof:t,type:e,key:i,ref:n===void 0?null:n,props:r}}e.Fragment=n,e.jsx=r,e.jsxs=r})),d=o(((e,t)=>{t.exports=u()}));
return Object.freeze({i:l,n:o,r:s,t:d});
})();

// Frozen module: core/react-IDFlRUvQ.js
const __react=(()=>{
const e=__rt.n;var t=e((e=>{var t=Symbol.for(`react.transitional.element`),n=Symbol.for(`react.portal`),r=Symbol.for(`react.fragment`),i=Symbol.for(`react.strict_mode`),a=Symbol.for(`react.profiler`),o=Symbol.for(`react.consumer`),s=Symbol.for(`react.context`),c=Symbol.for(`react.forward_ref`),l=Symbol.for(`react.suspense`),u=Symbol.for(`react.memo`),d=Symbol.for(`react.lazy`),f=Symbol.for(`react.activity`),p=Symbol.for(`react.view_transition`),m=Symbol.iterator;function h(e){return typeof e!=`object`||!e?null:(e=m&&e[m]||e[`@@iterator`],typeof e==`function`?e:null)}var g={isMounted:function(){return!1},enqueueForceUpdate:function(){},enqueueReplaceState:function(){},enqueueSetState:function(){}},_=Object.assign,v={};function y(e,t,n){this.props=e,this.context=t,this.refs=v,this.updater=n||g}y.prototype.isReactComponent={},y.prototype.setState=function(e,t){if(typeof e!=`object`&&typeof e!=`function`&&e!=null)throw Error(`takes an object of state variables to update or a function which returns an object of state variables.`);this.updater.enqueueSetState(this,e,t,`setState`)},y.prototype.forceUpdate=function(e){this.updater.enqueueForceUpdate(this,e,`forceUpdate`)};function b(){}b.prototype=y.prototype;function x(e,t,n){this.props=e,this.context=t,this.refs=v,this.updater=n||g}var S=x.prototype=new b;S.constructor=x,_(S,y.prototype),S.isPureReactComponent=!0;var C=Array.isArray;function w(){}var T={H:null,A:null,T:null,S:null},E=Object.prototype.hasOwnProperty;function D(e,n,r){var i=r.ref;return{$$typeof:t,type:e,key:n,ref:i===void 0?null:i,props:r}}function O(e,t){return D(e.type,t,e.props)}function k(e){return typeof e==`object`&&!!e&&e.$$typeof===t}function A(e){var t={"=":`=0`,":":`=2`};return`$`+e.replace(/[=:]/g,function(e){return t[e]})}var j=/\/+/g;function M(e,t){return typeof e==`object`&&e&&e.key!=null?A(``+e.key):t.toString(36)}function N(e){switch(e.status){case`fulfilled`:return e.value;case`rejected`:throw e.reason;default:switch(typeof e.status==`string`?e.then(w,w):(e.status=`pending`,e.then(function(t){e.status===`pending`&&(e.status=`fulfilled`,e.value=t)},function(t){e.status===`pending`&&(e.status=`rejected`,e.reason=t)})),e.status){case`fulfilled`:return e.value;case`rejected`:throw e.reason}}throw e}function P(e,r,i,a,o){var s=typeof e;(s===`undefined`||s===`boolean`)&&(e=null);var c=!1;if(e===null)c=!0;else switch(s){case`bigint`:case`string`:case`number`:c=!0;break;case`object`:switch(e.$$typeof){case t:case n:c=!0;break;case d:return c=e._init,P(c(e._payload),r,i,a,o)}}if(c)return o=o(e),c=a===``?`.`+M(e,0):a,C(o)?(i=``,c!=null&&(i=c.replace(j,`$&/`)+`/`),P(o,r,i,``,function(e){return e})):o!=null&&(k(o)&&(o=O(o,i+(o.key==null||e&&e.key===o.key?``:(``+o.key).replace(j,`$&/`)+`/`)+c)),r.push(o)),1;c=0;var l=a===``?`.`:a+`:`;if(C(e))for(var u=0;u<e.length;u++)a=e[u],s=l+M(a,u),c+=P(a,r,i,s,o);else if(u=h(e),typeof u==`function`)for(e=u.call(e),u=0;!(a=e.next()).done;)a=a.value,s=l+M(a,u++),c+=P(a,r,i,s,o);else if(s===`object`){if(typeof e.then==`function`)return P(N(e),r,i,a,o);throw r=String(e),Error(`Objects are not valid as a React child (found: `+(r===`[object Object]`?`object with keys {`+Object.keys(e).join(`, `)+`}`:r)+`). If you meant to render a collection of children, use an array instead.`)}return c}function F(e,t,n){if(e==null)return e;var r=[],i=0;return P(e,r,``,``,function(e){return t.call(n,e,i++)}),r}function I(e){if(e._status===-1){var t=e._result,n=t();n.then(function(t){(e._status===0||e._status===-1)&&(e._status=1,e._result=t,n.status===void 0&&(n.status=`fulfilled`,n.value=t))},function(t){(e._status===0||e._status===-1)&&(e._status=2,e._result=t,n.status===void 0&&(n.status=`rejected`,n.reason=t))}),e._status===-1&&(e._status=0,e._result=n)}if(e._status===1)return e._result.default;throw e._result}var L=typeof reportError==`function`?reportError:function(e){if(typeof window==`object`&&typeof window.ErrorEvent==`function`){var t=new window.ErrorEvent(`error`,{bubbles:!0,cancelable:!0,message:typeof e==`object`&&e&&typeof e.message==`string`?String(e.message):String(e),error:e});if(!window.dispatchEvent(t))return}else if(typeof process==`object`&&typeof process.emit==`function`){process.emit(`uncaughtException`,e);return}console.error(e)};function R(e){var t=T.T,n={};n.types=t===null?null:t.types,T.T=n;try{var r=e(),i=T.S;i!==null&&i(n,r),typeof r==`object`&&r&&typeof r.then==`function`&&r.then(w,L)}catch(e){L(e)}finally{t!==null&&n.types!==null&&(t.types=n.types),T.T=t}}function z(e){var t=T.T;if(t!==null){var n=t.types;n===null?t.types=[e]:n.indexOf(e)===-1&&n.push(e)}else R(z.bind(null,e))}var B={map:F,forEach:function(e,t,n){F(e,function(){t.apply(this,arguments)},n)},count:function(e){var t=0;return F(e,function(){t++}),t},toArray:function(e){return F(e,function(e){return e})||[]},only:function(e){if(!k(e))throw Error(`React.Children.only expected to receive a single React element child.`);return e}};e.Activity=f,e.Children=B,e.Component=y,e.Fragment=r,e.Profiler=a,e.PureComponent=x,e.StrictMode=i,e.Suspense=l,e.ViewTransition=p,e.__CLIENT_INTERNALS_DO_NOT_USE_OR_WARN_USERS_THEY_CANNOT_UPGRADE=T,e.__COMPILER_RUNTIME={__proto__:null,c:function(e){return T.H.useMemoCache(e)}},e.addTransitionType=z,e.cache=function(e){return function(){return e.apply(null,arguments)}},e.cacheSignal=function(){return null},e.cloneElement=function(e,t,n){if(e==null)throw Error(`The argument must be a React element, but you passed `+e+`.`);var r=_({},e.props),i=e.key;if(t!=null)for(a in t.key!==void 0&&(i=``+t.key),t)!E.call(t,a)||a===`key`||a===`__self`||a===`__source`||a===`ref`&&t.ref===void 0||(r[a]=t[a]);var a=arguments.length-2;if(a===1)r.children=n;else if(1<a){for(var o=Array(a),s=0;s<a;s++)o[s]=arguments[s+2];r.children=o}return D(e.type,i,r)},e.createContext=function(e){return e={$$typeof:s,_currentValue:e,_currentValue2:e,_threadCount:0,Provider:null,Consumer:null},e.Provider=e,e.Consumer={$$typeof:o,_context:e},e},e.createElement=function(e,t,n){var r,i={},a=null;if(t!=null)for(r in t.key!==void 0&&(a=``+t.key),t)E.call(t,r)&&r!==`key`&&r!==`__self`&&r!==`__source`&&(i[r]=t[r]);var o=arguments.length-2;if(o===1)i.children=n;else if(1<o){for(var s=Array(o),c=0;c<o;c++)s[c]=arguments[c+2];i.children=s}if(e&&e.defaultProps)for(r in o=e.defaultProps,o)i[r]===void 0&&(i[r]=o[r]);return D(e,a,i)},e.createRef=function(){return{current:null}},e.forwardRef=function(e){return{$$typeof:c,render:e}},e.isValidElement=k,e.lazy=function(e){return{$$typeof:d,_payload:{_status:-1,_result:e},_init:I}},e.memo=function(e,t){return{$$typeof:u,type:e,compare:t===void 0?null:t}},e.startTransition=R,e.unstable_useCacheRefresh=function(){return T.H.useCacheRefresh()},e.use=function(e){return T.H.use(e)},e.useActionState=function(e,t,n){return T.H.useActionState(e,t,n)},e.useCallback=function(e,t){return T.H.useCallback(e,t)},e.useContext=function(e){return T.H.useContext(e)},e.useDebugValue=function(){},e.useDeferredValue=function(e,t){return T.H.useDeferredValue(e,t)},e.useEffect=function(e,t){return T.H.useEffect(e,t)},e.useEffectEvent=function(e){return T.H.useEffectEvent(e)},e.useId=function(){return T.H.useId()},e.useImperativeHandle=function(e,t,n){return T.H.useImperativeHandle(e,t,n)},e.useInsertionEffect=function(e,t){return T.H.useInsertionEffect(e,t)},e.useLayoutEffect=function(e,t){return T.H.useLayoutEffect(e,t)},e.useMemo=function(e,t){return T.H.useMemo(e,t)},e.useOptimistic=function(e,t){return T.H.useOptimistic(e,t)},e.useReducer=function(e,t,n){return T.H.useReducer(e,t,n)},e.useRef=function(e){return T.H.useRef(e)},e.useState=function(e){return T.H.useState(e)},e.useSyncExternalStore=function(e,t,n){return T.H.useSyncExternalStore(e,t,n)},e.useTransition=function(){return T.H.useTransition()},e.version=`19.3.0`})),n=e(((e,n)=>{n.exports=t()}));
return Object.freeze({t:n});
})();

// Frozen module: core/react-facade.mjs
const __facade=(()=>{
// Transparent browser ESM adapter for previously verified MIT React 19.3.0 factory.
// No React hooks or validation reimplementation, no alternate runtime.
const {t:reactFactory}=__react;
const React = reactFactory();

return Object.freeze({default:React});
})();

// Frozen module: core/state.mjs
const __state=(()=>{










const React=__facade.default;

let toastsCounter = 1;

// Amount of toasts kept in `toast.getHistory()`. Dismissed toasts above this limit are
// dropped so long-running apps don't hold on to them (and their JSX) forever.
const MAX_HISTORY_SIZE = 100;



// A toast keeps the id it was given, otherwise it gets the next one from the counter.
// `custom` needs the same id `create` would pick, as it hands it to the JSX callback.
const getToastId = (data                           ) => {
  return typeof data?.id === 'number' || data?.id?.length > 0 ? data.id : toastsCounter++;
};

class Observer {
  subscribers                                                        ;
  toasts                                ;
  dismissedToasts                      ;
  // Dismissals that have been requested but not handed to the subscribers yet
          pendingDismissals                              ;

  constructor() {
    this.subscribers = [];
    this.toasts = [];
    this.dismissedToasts = new Set();
    this.pendingDismissals = new Map();
  }

  // We use arrow functions to maintain the correct `this` reference
  subscribe = (subscriber                                          ) => {
    this.subscribers.push(subscriber);

    // A toast can be created before the `Toaster` had a chance to subscribe, e.g. when it's
    // called in an effect of a component rendered above the `Toaster`. Replay whatever is
    // still active so it doesn't get lost.
    this.getActiveToasts().forEach((toast) => subscriber(toast          ));

    return () => {
      const index = this.subscribers.indexOf(subscriber);
      this.subscribers.splice(index, 1);
    };
  };

  publish = (data        ) => {
    this.subscribers.forEach((subscriber) => subscriber(data));
  };

  addToast = (data        ) => {
    this.publish(data);
    this.toasts = [...this.toasts, data];
    this.trimHistory();
  };

  // Keeps the history bounded without ever dropping a toast that's still on screen.
          trimHistory = () => {
    let toRemove = this.toasts.length - MAX_HISTORY_SIZE;
    if (toRemove <= 0) return;

    this.toasts = this.toasts.filter((toast) => {
      if (toRemove > 0 && this.dismissedToasts.has(toast.id)) {
        this.dismissedToasts.delete(toast.id);
        toRemove--;
        return false;
      }

      return true;
    });
  };

  create = (
    data




     ,
  ) => {
    const { message, ...rest } = data;
    const id = getToastId(data);

    // A dismissal that hasn't reached the subscribers yet gets cancelled: the toast is still
    // on screen, so this is an update of it rather than a new toast. Without this, creating a
    // toast right after dismissing the same id (React's double effect in StrictMode does
    // exactly that) would have the pending dismissal remove the toast that just got created.
    const pendingDismissal = this.pendingDismissals.get(id);
    if (pendingDismissal !== undefined) {
      cancelAnimationFrame(pendingDismissal);
      this.pendingDismissals.delete(id);
      this.dismissedToasts.delete(id);
    }

    const wasDismissed = this.dismissedToasts.has(id);
    const dismissible = data.dismissible === undefined ? true : data.dismissible;

    if (wasDismissed) {
      this.dismissedToasts.delete(id);
      // The previous toast with this id is gone, so this is a brand new toast. Drop the old
      // one instead of merging into it, otherwise its props (e.g. `action`) leak into the new one.
      this.toasts = this.toasts.filter((toast) => toast.id !== id);
    }

    const alreadyExists = wasDismissed
      ? undefined
      : this.toasts.find((toast) => {
          return toast.id === id;
        });

    if (alreadyExists) {
      this.toasts = this.toasts.map((toast) => {
        if (toast.id === id) {
          this.publish({ ...toast, ...data, id, title: message });
          return {
            ...toast,
            ...data,
            id,
            dismissible,
            title: message,
          };
        }

        return toast;
      });
    } else {
      this.addToast({ title: message, ...rest, dismissible, id });
    }

    return id;
  };

  dismiss = (id                  ) => {
    if (id === undefined || id === null) {
      this.getActiveToasts().forEach((toast) => {
        this.dismissedToasts.add(toast.id);
        this.subscribers.forEach((subscriber) => subscriber({ id: toast.id, dismiss: true }));
      });

      return id;
    }

    this.dismissedToasts.add(id);

    const alreadyPending = this.pendingDismissals.get(id);
    if (alreadyPending !== undefined) {
      cancelAnimationFrame(alreadyPending);
    }

    this.pendingDismissals.set(
      id,
      requestAnimationFrame(() => {
        this.pendingDismissals.delete(id);
        this.subscribers.forEach((subscriber) => subscriber({ id, dismiss: true }));
      }),
    );

    return id;
  };

  message = (message                          , data                ) => {
    // `type: undefined` resets the type when this updates a toast that had one, e.g. turning
    // a loading toast into a plain one.
    return this.create({ ...data, message, type: undefined });
  };

  error = (message                          , data                ) => {
    return this.create({ ...data, message, type: 'error' });
  };

  success = (message                          , data                ) => {
    return this.create({ ...data, type: 'success', message });
  };

  info = (message                          , data                ) => {
    return this.create({ ...data, type: 'info', message });
  };

  warning = (message                          , data                ) => {
    return this.create({ ...data, type: 'warning', message });
  };

  loading = (message                          , data                ) => {
    return this.create({ ...data, type: 'loading', message });
  };

  promise =            (promise                     , data                         ) => {
    if (!data) {
      // Nothing to show
      return;
    }

    let id                              = undefined;
    if (data.loading !== undefined) {
      id = this.create({
        ...data,
        promise,
        type: 'loading',
        message: data.loading,
        description: typeof data.description !== 'function' ? data.description : undefined,
      });
    }

    const p = Promise.resolve(promise instanceof Function ? promise() : promise);

    let shouldDismiss = id !== undefined;
    let result                                              ;

    const originalPromise = p
      .then(async (response) => {
        result = ['resolve', response];
        const isReactElementResponse = React.isValidElement(response);
        if (isReactElementResponse) {
          shouldDismiss = false;
          this.create({ id, type: 'default', message: response });
        } else if (isHttpResponse(response) && !response.ok) {
          shouldDismiss = false;

          const promiseData =
            typeof data.error === 'function' ? await data.error(`HTTP error! status: ${response.status}`) : data.error;

          const description =
            typeof data.description === 'function'
              ? await data.description(`HTTP error! status: ${response.status}`)
              : data.description;

          const isExtendedResult = typeof promiseData === 'object' && !React.isValidElement(promiseData);

          const toastSettings                         = isExtendedResult
            ? (promiseData                          )
            : { message: promiseData };

          this.create({ id, type: 'error', description, ...toastSettings });
        } else if (response instanceof Error) {
          shouldDismiss = false;

          const promiseData = typeof data.error === 'function' ? await data.error(response) : data.error;

          const description =
            typeof data.description === 'function' ? await data.description(response) : data.description;

          const isExtendedResult = typeof promiseData === 'object' && !React.isValidElement(promiseData);

          const toastSettings                         = isExtendedResult
            ? (promiseData                          )
            : { message: promiseData };

          this.create({ id, type: 'error', description, ...toastSettings });
        } else if (data.success !== undefined) {
          shouldDismiss = false;
          const promiseData = typeof data.success === 'function' ? await data.success(response) : data.success;

          const description =
            typeof data.description === 'function' ? await data.description(response) : data.description;

          const isExtendedResult = typeof promiseData === 'object' && !React.isValidElement(promiseData);

          const toastSettings                         = isExtendedResult
            ? (promiseData                          )
            : { message: promiseData };

          this.create({ id, type: 'success', description, ...toastSettings });
        }
      })
      .catch(async (error) => {
        result = ['reject', error];
        if (data.error !== undefined) {
          shouldDismiss = false;
          const promiseData = typeof data.error === 'function' ? await data.error(error) : data.error;

          const description = typeof data.description === 'function' ? await data.description(error) : data.description;

          const isExtendedResult = typeof promiseData === 'object' && !React.isValidElement(promiseData);

          const toastSettings                         = isExtendedResult
            ? (promiseData                          )
            : { message: promiseData };

          this.create({ id, type: 'error', description, ...toastSettings });
        }
      })
      .finally(() => {
        if (shouldDismiss) {
          // Toast is still in load state (and will be indefinitely — dismiss it)
          this.dismiss(id);
          id = undefined;
        }

        data.finally?.();
      });

    const unwrap = () =>
      new Promise           ((resolve, reject) =>
        originalPromise.then(() => (result[0] === 'reject' ? reject(result[1]) : resolve(result[1]))).catch(reject),
      );

    if (typeof id !== 'string' && typeof id !== 'number') {
      // cannot Object.assign on undefined
      return { unwrap };
    } else {
      return Object.assign(id, { unwrap });
    }
  };

  custom = (jsx                                             , data                ) => {
    const id = getToastId(data);
    // A custom toast has no type, so it resets the one of the toast it replaces
    this.create({ ...data, jsx: jsx(id), id, type: undefined });
    return id;
  };

  getActiveToasts = () => {
    return this.toasts.filter((toast) => !this.dismissedToasts.has(toast.id));
  };
}

const ToastState = new Observer();

// bind this to the toast function
const toastFunction = (message        , data                ) => {
  return ToastState.message(message, data);
};

const isHttpResponse = (data     )                   => {
  return (
    data &&
    typeof data === 'object' &&
    'ok' in data &&
    typeof data.ok === 'boolean' &&
    'status' in data &&
    typeof data.status === 'number'
  );
};

const basicToast = toastFunction;

const getHistory = () => ToastState.toasts;
const getToasts = () => ToastState.getActiveToasts();

// We use `Object.assign` to maintain the correct types as we would lose them otherwise
const toast = Object.assign(
  basicToast,
  {
    success: ToastState.success,
    info: ToastState.info,
    warning: ToastState.warning,
    error: ToastState.error,
    custom: ToastState.custom,
    message: ToastState.message,
    promise: ToastState.promise,
    dismiss: ToastState.dismiss,
    loading: ToastState.loading,
  },
  { getHistory, getToasts },
);

return Object.freeze({ToastState,toast});
})();

// Frozen module: core/core-browser.mjs
const __core=(()=>{
// Explicit boundary: only official Sonner state core, NOT the original Toaster UI.
const {ToastState,toast}=__state;
return Object.freeze({ToastState,toast});
})();

// Frozen module: shared/art.mjs
const __art=(()=>{
// Original, fictional, hand-authored vector negative-like contact frames. No photo, network or external assets.
// Artwork markup below is fixed author data; captions never enter it.
const ART=Object.freeze({
  window:`<rect width="320" height="240" fill="#223c45"/><rect x="22" y="18" width="276" height="204" rx="4" fill="#122933" stroke="#69827f" stroke-width="5"/>
    <rect x="35" y="30" width="250" height="176" fill="#436873"/><path d="M35 138L100 99L144 117L209 68L285 99V206H35Z" fill="#253f48"/>
    <path d="M35 158L112 111L174 142L227 102L285 125V206H35Z" fill="#2f4b51"/>
    <rect x="177" y="94" width="64" height="84" fill="#b98756"/><rect x="186" y="104" width="46" height="65" fill="#f2c681"/><path d="M209 104V169M186 135H232" stroke="#c79868" stroke-width="3"/>
    <path d="M35 88H285M35 166H285M106 30V206M218 30V206" stroke="#233b40" stroke-width="6"/>
    <g stroke="#b9d7ce" stroke-linecap="round" opacity=".62"><path d="M51 40v20M68 75v31M81 116v17M94 44v25M126 74v33M143 151v27M159 43v17M170 96v34M248 41v31M260 129v23M273 88v19"/></g>
    <path d="M33 208H287" stroke="#ceb995" stroke-width="5"/><ellipse cx="210" cy="184" rx="24" ry="4" fill="#d9a369" opacity=".42"/>`,
  umbrella:`<rect width="320" height="240" fill="#263f45"/><path d="M0 75H320V240H0Z" fill="#36545b"/>
    <path d="M0 149L90 110L188 131L320 109V240H0Z" fill="#243a41"/><g stroke="#577378" stroke-width="2"><path d="M0 173L320 136M0 209L320 171M74 240L176 133M181 240L230 139"/></g>
    <ellipse cx="162" cy="196" rx="93" ry="18" fill="#49696d"/><ellipse cx="163" cy="197" rx="73" ry="10" fill="#78958b"/>
    <path d="M89 100Q121 49 154 100Z" fill="#cf8a69"/><path d="M89 100Q122 77 154 100" fill="#a65e58"/><path d="M122 100v42q0 9 9 9" fill="none" stroke="#e7c297" stroke-width="3"/>
    <path d="M171 119Q196 77 225 119Z" fill="#a5bab0"/><path d="M197 119v28q0 7 7 7" fill="none" stroke="#d2e1c7" stroke-width="3"/>
    <path d="M106 174L146 174L131 189L115 187Z" fill="#bf8f77" opacity=".65"/><path d="M184 187L213 187L198 203Z" fill="#b7cfbb" opacity=".55"/>
    <path d="M264 35V150M253 35H275" stroke="#1c2e35" stroke-width="5"/><circle cx="264" cy="35" r="10" fill="#f0c87c"/>
    <g fill="#cfdfd3" opacity=".5"><circle cx="42" cy="142" r="2"/><circle cx="84" cy="159" r="1.5"/><circle cx="219" cy="164" r="1.5"/><circle cx="279" cy="184" r="2"/></g>`,
  platform:`<rect width="320" height="240" fill="#24343d"/><rect y="105" width="320" height="135" fill="#344d55"/>
    <path d="M0 45H320L288 88H26Z" fill="#142a33"/><path d="M26 88H290" stroke="#7a8b87" stroke-width="4"/>
    <path d="M55 87V167M258 87V155" stroke="#142a33" stroke-width="7"/><path d="M0 184L320 151M0 225L320 188" stroke="#a3b0a0" stroke-width="3"/>
    <path d="M0 195L320 163M0 236L320 199" stroke="#172b31" stroke-width="7"/>
    <rect x="121" y="98" width="74" height="31" rx="2" fill="#819486" stroke="#172b31" stroke-width="3"/><path d="M131 109H184M131 117H173" stroke="#e3d5a1" stroke-width="2"/>
    <g fill="#f1cc85"><rect x="70" y="59" width="38" height="5" rx="2"/><rect x="142" y="59" width="38" height="5" rx="2"/><rect x="214" y="59" width="38" height="5" rx="2"/></g>
    <path d="M149 152L149 133M169 152L169 133" stroke="#cdbc9d" stroke-width="2"/><rect x="141" y="128" width="38" height="5" fill="#ad9470"/>
    <path d="M85 180L180 167L189 173L100 189Z" fill="#b9b6a0" opacity=".35"/>`
});

return Object.freeze({ART});
})();

const __fixture=(()=>{
const fixture = {
  "title": "雨后暗房",
  "subTitle": "接触印样台",
  "note": "三张手绘虚构取景 · 可主动在同地址本机留档",
  "protocol": {
    "developMs": 9000,
    "actionToastMs": 4200,
    "inspectionMs": 650,
    "undoMs": 5000
  },
  "items": [
    {
      "id": "window",
      "title": "窗灯",
      "description": "雨水沿着长窗往下走，室内只有一盏暖灯。",
      "defaultCaption": "窗里还有一盏灯",
      "defaultCrop": "full",
      "art": "window"
    },
    {
      "id": "umbrella",
      "title": "伞影",
      "description": "湿石板上两道伞影，想留住路灯与水洼。",
      "defaultCaption": "雨刚停，倒影还在",
      "defaultCrop": "tight",
      "art": "umbrella"
    },
    {
      "id": "platform",
      "title": "末班站台",
      "description": "远处站牌和等待的灯，虚构的一处小站。",
      "defaultCaption": "最后一班没有赶路的人",
      "defaultCrop": "full",
      "art": "platform"
    }
  ],
  "crops": [
    {
      "id": "full",
      "label": "完整底片",
      "viewBox": "0 0 320 240"
    },
    {
      "id": "tight",
      "label": "收紧裁切",
      "viewBox": "44 32 232 174"
    }
  ]
};

return Object.freeze({fixture});
})();
