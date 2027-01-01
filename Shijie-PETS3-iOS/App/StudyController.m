#import "StudyController.h"
#import "StudyServices.h"
#import <WebKit/WebKit.h>
#import <AVFoundation/AVFoundation.h>

@interface ScriptProxy : NSObject <WKScriptMessageHandler>
@property(nonatomic, weak) id<WKScriptMessageHandler> owner;
@end
@implementation ScriptProxy
- (void)userContentController:(WKUserContentController *)controller didReceiveScriptMessage:(WKScriptMessage *)message {
    [self.owner userContentController:controller didReceiveScriptMessage:message];
}
@end

static NSString *JSON(id value) {
    NSData *payload=[NSJSONSerialization dataWithJSONObject:value options:0 error:nil];
    return [[NSString alloc] initWithData:payload encoding:NSUTF8StringEncoding];
}

@interface StudyController () <WKNavigationDelegate, WKScriptMessageHandler, AVAudioRecorderDelegate, AVAudioPlayerDelegate, AVSpeechSynthesizerDelegate>
@property(nonatomic,strong) WKWebView *web;
@property(nonatomic,strong) StudyServices *services;
@property(nonatomic,strong) NSURL *webRoot;
@property(nonatomic,strong) NSURL *stateURL;
@property(nonatomic,strong) NSURL *clipURL;
@property(nonatomic,strong) AVAudioRecorder *recorder;
@property(nonatomic,strong) NSTimer *peakTimer;
@property(nonatomic,strong) NSMutableArray *peakSeries;
@property(nonatomic,strong) AVAudioPlayer *player;
@property(nonatomic,strong) AVSpeechSynthesizer *speaker;
@property(nonatomic,strong) AVSpeechUtterance *currentSpeech;
@property(nonatomic,copy) NSString *latest;
@property(nonatomic,strong) dispatch_queue_t writes;
@property(nonatomic) NSInteger permissionRequest;
@property(nonatomic) BOOL waiting;
@property(nonatomic) BOOL readFailed;
@end

@implementation StudyController
- (void)viewDidLoad {
    [super viewDidLoad];
    self.view.backgroundColor=[UIColor colorWithRed:246/255.0 green:249/255.0 blue:248/255.0 alpha:1];
    self.writes=dispatch_queue_create("cn.shijie.pets3.progress", DISPATCH_QUEUE_SERIAL);
    NSFileManager *fm=NSFileManager.defaultManager;
    NSURL *support=[fm URLForDirectory:NSApplicationSupportDirectory inDomain:NSUserDomainMask appropriateForURL:nil create:YES error:nil];
    self.stateURL=[support URLByAppendingPathComponent:@"study-v1.json"];
    self.clipURL=[[NSURL fileURLWithPath:NSTemporaryDirectory() isDirectory:YES] URLByAppendingPathComponent:@"speaking.m4a"];
    [fm removeItemAtURL:self.clipURL error:nil];
    if (self.stateURL && [fm fileExistsAtPath:self.stateURL.path]) {
        self.latest=[NSString stringWithContentsOfURL:self.stateURL encoding:NSUTF8StringEncoding error:nil];
        NSData *data=[self.latest dataUsingEncoding:NSUTF8StringEncoding];
        self.readFailed=!data || ![[NSJSONSerialization JSONObjectWithData:data options:0 error:nil] isKindOfClass:NSDictionary.class];
        if(self.readFailed) self.latest=nil;
    } else if (!self.stateURL) self.readFailed=YES;
    self.webRoot=[NSBundle.mainBundle.resourceURL URLByAppendingPathComponent:@"Web" isDirectory:YES];
    self.speaker=[AVSpeechSynthesizer new];
    self.speaker.delegate=self;
    __weak typeof(self) weakSelf=self;
    self.services=[[StudyServices alloc] initWithReply:^(NSString *name, NSArray *args) {
        [weakSelf emit:name args:args];
    }];
    WKWebViewConfiguration *config=[WKWebViewConfiguration new];
    config.websiteDataStore=WKWebsiteDataStore.nonPersistentDataStore;
    ScriptProxy *proxy=[ScriptProxy new]; proxy.owner=self;
    [config.userContentController addScriptMessageHandler:proxy name:@"study"];
    self.web=[[WKWebView alloc] initWithFrame:CGRectZero configuration:config];
    self.web.navigationDelegate=self;
    self.web.opaque=NO;
    self.web.backgroundColor=self.view.backgroundColor;
    self.web.scrollView.contentInsetAdjustmentBehavior=UIScrollViewContentInsetAdjustmentNever;
    self.web.scrollView.keyboardDismissMode=UIScrollViewKeyboardDismissModeInteractive;
    self.web.translatesAutoresizingMaskIntoConstraints=NO;
    [self.view addSubview:self.web];
    UILayoutGuide *safe=self.view.safeAreaLayoutGuide;
    [NSLayoutConstraint activateConstraints:@[
        [self.web.topAnchor constraintEqualToAnchor:safe.topAnchor],
        [self.web.leadingAnchor constraintEqualToAnchor:safe.leadingAnchor],
        [self.web.trailingAnchor constraintEqualToAnchor:safe.trailingAnchor],
        [self.web.bottomAnchor constraintEqualToAnchor:self.view.keyboardLayoutGuide.topAnchor]
    ]];
    [NSNotificationCenter.defaultCenter addObserver:self selector:@selector(interrupted:) name:AVAudioSessionInterruptionNotification object:AVAudioSession.sharedInstance];
    [self loadStudy];
}
- (void)loadStudy {
    NSDictionary *seed=@{@"state":self.latest?:@"", @"cached":self.services.cacheList?:@[],@"readFailed":@(self.readFailed)};
    NSString *source=[NSString stringWithFormat:@"window.shijieSeed=%@;",JSON(seed)];
    WKUserContentController *controller=self.web.configuration.userContentController;
    [controller removeAllUserScripts];
    [controller addUserScript:[[WKUserScript alloc] initWithSource:source injectionTime:WKUserScriptInjectionTimeAtDocumentStart forMainFrameOnly:YES]];
    [self.web loadFileURL:[self.webRoot URLByAppendingPathComponent:@"index.html"] allowingReadAccessToURL:self.webRoot];
}
- (void)webView:(WKWebView *)webView decidePolicyForNavigationAction:(WKNavigationAction *)action decisionHandler:(void (^)(WKNavigationActionPolicy))decision {
    NSURL *url=action.request.URL;
    BOOL local=url.isFileURL && [url.path isEqualToString:[self.webRoot.path stringByAppendingPathComponent:@"index.html"]];
    decision(local && action.targetFrame.isMainFrame ? WKNavigationActionPolicyAllow : WKNavigationActionPolicyCancel);
}
- (void)webViewWebContentProcessDidTerminate:(WKWebView *)webView {
    [self clearAudio]; [self silence]; [self.services pause]; [self loadStudy];
}
- (void)webView:(WKWebView *)webView didFinishNavigation:(WKNavigation *)navigation {
    if(self.readFailed) [self message:@"本机记录读取失败，已停止写入以保护已有进度。请重新打开应用。"];
#if DEBUG && TARGET_OS_SIMULATOR
    if ([NSProcessInfo.processInfo.arguments containsObject:@"--check-ui"]) {
        [webView evaluateJavaScript:@"[typeof Study==='object' && !storageError,typeof Pets==='object',Object.keys(bank).length,exams.length,periods.length,!!document.querySelector('[data-act=daily]'),Object.keys(syllabusBank).length,syllabusPlan().length,!!document.querySelector('[data-act=syHome]'),typeof beginDictation==='function' && typeof trainingReport==='function',coachBank.reduce((n,g)=>n+g[2].length,0),!!document.querySelector('[data-act=ctHome]') && typeof coachHub==='function',soundPairs.length,typeof sprintHub==='function' && typeof revisionMetrics==='function' && !!document.querySelector('[data-act=fpOpen]')]" completionHandler:^(id result,NSError *error) {
            if ([result isKindOfClass:NSArray.class]) {
                NSURL *docs=[NSFileManager.defaultManager URLsForDirectory:NSDocumentDirectory inDomains:NSUserDomainMask].firstObject;
                [[NSJSONSerialization dataWithJSONObject:result options:0 error:nil] writeToURL:[docs URLByAppendingPathComponent:@"ui-test.json"] atomically:YES];
            }
        }];
    }
#endif
}
- (void)emit:(NSString *)name args:(NSArray *)args {
    NSAssert(NSThread.isMainThread,@"UI thread required");
    [self.web callAsyncJavaScript:@"const callback=window[fn]; if(typeof callback==='function') callback(...args);"
                       arguments:@{@"fn":name,@"args":args} inFrame:nil inContentWorld:WKContentWorld.pageWorld completionHandler:nil];
}
- (void)message:(NSString *)message { [self emit:@"showMessage" args:@[message]]; }
- (void)audio:(NSString *)state text:(NSString *)text { [self emit:@"audioEvent" args:@[state,text]]; }
- (void)save:(NSString *)value {
    if(self.readFailed || !self.stateURL)return;
    if(value.length>4000000){[self message:@"学习记录过大，保存失败。"];return;}
    self.latest=value;
    NSURL *file=self.stateURL;
    dispatch_async(self.writes,^{
        NSData *bytes=[value dataUsingEncoding:NSUTF8StringEncoding];
        if(![bytes writeToURL:file options:NSDataWritingAtomic|NSDataWritingFileProtectionCompleteUntilFirstUserAuthentication error:nil]) {
            dispatch_async(dispatch_get_main_queue(),^{[self message:@"保存进度失败，请检查设备存储空间。"];});
        }
    });
}
- (void)userContentController:(WKUserContentController *)controller didReceiveScriptMessage:(WKScriptMessage *)message {
    if(!message.frameInfo.mainFrame || ![message.name isEqualToString:@"study"] || ![message.body isKindOfClass:NSDictionary.class])return;
    NSURL *url=self.web.URL;
    if(!url.isFileURL || ![url.path isEqualToString:[self.webRoot.path stringByAppendingPathComponent:@"index.html"]])return;
    NSString *cmd=message.body[@"cmd"]; NSArray *args=message.body[@"args"];
    if(![cmd isKindOfClass:NSString.class]||![args isKindOfClass:NSArray.class])return;
    if([cmd isEqual:@"save"] && [args.firstObject isKindOfClass:NSString.class]) [self save:args.firstObject];
    else if([cmd isEqual:@"speak"] && args.count==2 && [args[0] isKindOfClass:NSString.class] && [args[1] isKindOfClass:NSNumber.class]) [self speak:args[0] speed:[args[1] doubleValue]];
    else if([cmd isEqual:@"silence"]) [self silence];
    else if([cmd isEqual:@"record"]) [self requestRecording];
    else if([cmd isEqual:@"endRecord"]) [self finishRecording];
    else if([cmd isEqual:@"replay"]) [self replay];
    else if([cmd isEqual:@"stopPlay"]) [self stopPlay:YES];
    else if([cmd isEqual:@"clearAudio"]) [self clearAudio];
    else [self.services handle:cmd args:args];
}
- (void)idleAudio {
    if(!self.recorder&&!self.player&&!self.currentSpeech)
        [AVAudioSession.sharedInstance setActive:NO withOptions:AVAudioSessionSetActiveOptionNotifyOthersOnDeactivation error:nil];
}
- (BOOL)configureAudio:(BOOL)record {
    AVAudioSession *session=AVAudioSession.sharedInstance;
    return [session setCategory:record?AVAudioSessionCategoryPlayAndRecord:AVAudioSessionCategoryPlayback
                     withOptions:record?AVAudioSessionCategoryOptionDefaultToSpeaker:AVAudioSessionCategoryOptionDuckOthers error:nil]
        && [session setActive:YES error:nil];
}
- (void)silence {
    if(self.currentSpeech){self.currentSpeech=nil;[self.speaker stopSpeakingAtBoundary:AVSpeechBoundaryImmediate];[self idleAudio];}
}
- (void)speak:(NSString *)line speed:(double)speed {
    if(self.recorder||self.player||self.waiting||!line.length||line.length>3500)return;
    [self silence];
    AVSpeechSynthesisVoice *voice=[AVSpeechSynthesisVoice voiceWithLanguage:@"en-US"]?:[AVSpeechSynthesisVoice voiceWithLanguage:@"en-GB"];
    if(!voice||![self configureAudio:NO]){[self message:@"英语语音暂不可用，请检查系统语音设置。"];return;}
    AVSpeechUtterance *speech=[[AVSpeechUtterance alloc] initWithString:line];
    speech.voice=voice; speech.rate=AVSpeechUtteranceDefaultSpeechRate*MAX(.65,MIN(speed,1.3));
    self.currentSpeech=speech;
    [self.speaker speakUtterance:speech];
}
- (void)speechSynthesizer:(AVSpeechSynthesizer *)synth didFinishSpeechUtterance:(AVSpeechUtterance *)speech {
    if(self.currentSpeech==speech){self.currentSpeech=nil;[self idleAudio];}
}
- (void)requestRecording {
    [self silence];[self stopPlay:NO];
    if(self.recorder||self.waiting)return;
    self.waiting=YES;
    NSInteger request=++self.permissionRequest;
    [AVAudioSession.sharedInstance requestRecordPermission:^(BOOL granted) {
        dispatch_async(dispatch_get_main_queue(),^{
            if(request!=self.permissionRequest)return;
            self.waiting=NO;
            if(!granted){[self audio:@"error" text:@"未开启麦克风权限，仍可使用计时练习。"];return;}
            if(![self configureAudio:YES]){[self audio:@"error" text:@"麦克风暂不可用。"];return;}
            [NSFileManager.defaultManager removeItemAtURL:self.clipURL error:nil];
            NSDictionary *settings=@{AVFormatIDKey:@(kAudioFormatMPEG4AAC),AVSampleRateKey:@44100,AVNumberOfChannelsKey:@1,AVEncoderBitRateKey:@64000};
            self.recorder=[[AVAudioRecorder alloc] initWithURL:self.clipURL settings:settings error:nil];
            self.recorder.delegate=self;
            self.recorder.meteringEnabled=YES;
            if([self.recorder recordForDuration:120]) {
                [self audio:@"recording" text:@""];
                self.peakSeries=[NSMutableArray array];
                __weak StudyController *weakSelf=self;
                self.peakTimer=[NSTimer scheduledTimerWithTimeInterval:0.10 repeats:YES block:^(NSTimer *timer) {
                    StudyController *controller=weakSelf;
                    AVAudioRecorder *mic=controller.recorder;
                    if(!mic || controller.peakSeries.count>=1250){[timer invalidate];return;}
                    [mic updateMeters];
                    NSInteger millis=(NSInteger)(1000.0*mic.currentTime);
                    float db=[mic peakPowerForChannel:0];
                    if(db>=-160 && db<=0)[controller.peakSeries addObject:@[@(millis),@((NSInteger)db)]];
                }];
            }
            else { [self clearAudio];[self audio:@"error" text:@"录音启动失败，请重试。"]; }
        });
    }];
}
- (void)endMeter:(BOOL)send {
    [self.peakTimer invalidate];self.peakTimer=nil;
    if(send && self.peakSeries.count)[self emit:@"voiceEnvelope" args:@[[self.peakSeries copy]]];
    self.peakSeries=nil;
}
- (void)finishRecording {
    if(!self.recorder)return;
    self.recorder.delegate=nil;
    [self.recorder stop];self.recorder=nil;
    [self idleAudio];
    BOOL ok=[NSFileManager.defaultManager fileExistsAtPath:self.clipURL.path];
    [self endMeter:ok];
    if(ok) [self audio:@"ready" text:@""];
    else [self audio:@"error" text:@"未能保存本次录音。"];
}
- (void)audioRecorderDidFinishRecording:(AVAudioRecorder *)recorder successfully:(BOOL)ok {
    if(recorder!=self.recorder)return;
    [self endMeter:ok];
    self.recorder=nil;[self idleAudio];
    [self audio:ok?@"ready":@"error" text:ok?@"":@"录音失败，请重试。"];
}
- (void)replay {
    if(self.recorder||self.waiting||self.player)return;
    [self silence];
    if(![self configureAudio:NO]){[self audio:@"error" text:@"回放暂不可用。"];return;}
    self.player=[[AVAudioPlayer alloc] initWithContentsOfURL:self.clipURL error:nil];self.player.delegate=self;
    if([self.player play])[self audio:@"playing" text:@""];
    else {[self stopPlay:NO];[self audio:@"error" text:@"没有可回听的录音。"];}
}
- (void)stopPlay:(BOOL)notify {
    self.player.delegate=nil;
    [self.player stop];self.player=nil;[self idleAudio];
    if(notify)[self audio:@"ready" text:@""];
}
- (void)audioPlayerDidFinishPlaying:(AVAudioPlayer *)player successfully:(BOOL)ok {
    if(player==self.player)[self stopPlay:YES];
}
- (void)clearAudio {
    [self endMeter:NO];
    ++self.permissionRequest;self.waiting=NO;
    self.recorder.delegate=nil;[self.recorder stop];self.recorder=nil;
    [self stopPlay:NO];[NSFileManager.defaultManager removeItemAtURL:self.clipURL error:nil];
}
- (void)interrupted:(NSNotification *)notice {
    if([notice.userInfo[AVAudioSessionInterruptionTypeKey] integerValue]==AVAudioSessionInterruptionTypeBegan)
        dispatch_async(dispatch_get_main_queue(),^{[self pauseForBackground];});
}
- (void)pauseForBackground {
    [self silence];[self finishRecording];
    if(self.waiting){self.waiting=NO;++self.permissionRequest;[self audio:@"error" text:@"已取消录音。"];}
    if(self.player)[self stopPlay:YES];
    [self.services pause];
    dispatch_sync(self.writes,^{});
}
- (void)dealloc {
    [NSNotificationCenter.defaultCenter removeObserver:self];
    [self.web.configuration.userContentController removeScriptMessageHandlerForName:@"study"];
    [self.services close];[self clearAudio];
}
@end
