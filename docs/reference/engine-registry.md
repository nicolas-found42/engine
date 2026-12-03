# Engine registry

Lookup for the thirteen engine modules. Learn: [engine module](learn.html#engine-module).

## ENGINES

```js
export const ENGINES = [v8, inline4, rotary, /* ... */];
```

The modules in main-menu order. The index in this array is the keyboard shortcut index. Learn: [engine module](learn.html#engine-module).

## getEngineModule()

```js
getEngineModule(id);
```

Returns the module whose `meta.id` matches `id`, or `null`. Learn: [engine module](learn.html#engine-module).

## DEFAULT_ENGINE_ID

```js
export const DEFAULT_ENGINE_ID = 'v8';
```

The id used when no engine is requested. Learn: [test cell](learn.html#the-test-cell-and-the-problem).
