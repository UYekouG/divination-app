// 罐头系列音效的占位层：真正的音效文件由后续提供。
// 页面只调用这几个命名函数，不关心背后是不是真的在放声音——
// 以后接 expo-av 的时候，只需要把每个函数内部换成真正的播放逻辑，调用方完全不用改。
// 现在先什么都不做（no-op），避免在没有音频文件的情况下引入会崩溃的播放调用。

export function playCanOpen(): void {}

// 用户拖动罐子摇晃时调用——每次手势开始触发一次就好，不用跟着每帧位移狂触发
export function playCanShake(): void {}

export function playCanClose(): void {}

export function playPullTab(): void {}

export function playCanPlace(): void {}

export function playContentReveal(): void {}
