// JARVIS // DUO — native shell for iPhone Duo.
// A thin WKWebView host: bundled pixel UI, hinge posture, haptics, 16 kHz voice capture.
#import <UIKit/UIKit.h>
#import <WebKit/WebKit.h>
#import <AVFoundation/AVFoundation.h>
#import <objc/runtime.h>
#import <objc/message.h>
#include "robot_audio.h"
#if __has_include(<UIKit/UIHingeInteraction.h>)
#import <UIKit/UIHingeInteraction.h>
#import <UIKit/UIViewReservedRegion.h>
#endif

static NSString *JSString(id obj) {
    NSData *d = [NSJSONSerialization dataWithJSONObject:obj options:NSJSONWritingFragmentsAllowed error:nil];
    return d ? [[NSString alloc] initWithData:d encoding:NSUTF8StringEncoding] : @"null";
}

// Match the chat and bolt sprites used by the arcade interface.
static const char *const DuoToolbarChat[9] = {
    "kkkkkkkkk", "kccccccck", "kckkkkkck", "kccccccck", "kckkkccck", "kccccccck", "kkkkkkkkk", "..kk.....", ".k......."
};
static const char *const DuoToolbarBolt[9] = {
    "....kkk", "...kyyk", "..kyyk.", ".kyyyk.", "kkkyyk.", "..kyk..", ".kyk...", ".kk....", "k......"
};

static UIImage *DuoToolbarImage(const char *const rows[9], NSUInteger columns, UIColor *color) {
    const CGFloat pixel = 3;
    const CGFloat size = 9 * pixel;
    const CGFloat inset = (size - columns * pixel) / 2;
    UIColor *outline = [UIColor colorWithRed:0.086 green:0.059 blue:0.145 alpha:1];
    UIGraphicsImageRenderer *renderer = [[UIGraphicsImageRenderer alloc] initWithSize:CGSizeMake(size, size)];
    UIImage *image = [renderer imageWithActions:^(__unused UIGraphicsImageRendererContext *context) {
        for (NSUInteger y = 0; y < 9; y++) {
            for (NSUInteger x = 0; x < columns; x++) {
                const char shade = rows[y][x];
                if (shade == '.') continue;
                [(shade == 'k' ? outline : color) setFill];
                UIRectFill(CGRectMake(inset + x * pixel, y * pixel, pixel, pixel));
            }
        }
    }];
    return [image imageWithRenderingMode:UIImageRenderingModeAlwaysOriginal];
}

static NSURL *DuoWidgetDirectory(void) {
    static NSURL *directory;
    static dispatch_once_t once;
    dispatch_once(&once, ^{
        NSString *group = @"group.com.jarvis.duo.session";
        NSFileManager *files = NSFileManager.defaultManager;
        directory = [files containerURLForSecurityApplicationGroupIdentifier:group];
        if (directory) return;
        NSURL *profileURL = [NSBundle.mainBundle URLForResource:@"embedded" withExtension:@"mobileprovision"];
        if (!profileURL) return;
        NSData *profile = [NSData dataWithContentsOfURL:profileURL];
        NSData *open = [@"<?xml" dataUsingEncoding:NSUTF8StringEncoding];
        NSData *close = [@"</plist>" dataUsingEncoding:NSUTF8StringEncoding];
        NSRange start = [profile rangeOfData:open options:0 range:NSMakeRange(0, profile.length)];
        if (!profile || start.location == NSNotFound) return;
        NSRange end = [profile rangeOfData:close options:0 range:NSMakeRange(start.location, profile.length - start.location)];
        if (end.location == NSNotFound) return;
        NSData *xml = [profile subdataWithRange:NSMakeRange(start.location, NSMaxRange(end) - start.location)];
        NSDictionary *plist = [NSPropertyListSerialization propertyListWithData:xml options:0 format:nil error:nil];
        NSArray *groups = plist[@"Entitlements"][@"com.apple.security.application-groups"];
        NSString *prefix = [group stringByAppendingString:@"."];
        for (NSString *signedGroup in groups) {
            if ([signedGroup hasPrefix:prefix]) {
                directory = [files containerURLForSecurityApplicationGroupIdentifier:signedGroup];
                if (directory) break;
            }
        }
    });
    return directory;
}

@interface DuoRootView : UIView
@end

@implementation DuoRootView
+ (BOOL)requiresConstraintBasedLayout { return YES; }
- (void)updateConstraints {
#if __has_include(<UIKit/UIHingeInteraction.h>)
    if (@available(iOS 27.1, *)) {
        // Register for layout invalidation when UIKit moves the division.
        [self reservedRegionsOfKind:UIViewReservedRegionKind.divisionRegionKind
                            options:UIViewReservedRegionQueryOptionsIncludeInactive];
        [self reservedRegionsOfKind:UIViewReservedRegionKind.occlusionRegionKind];
        [self setNeedsLayout];
    }
#endif
    [super updateConstraints];
}
@end

@interface DuoNavigationController : UINavigationController
@end

@implementation DuoNavigationController
- (UIViewController *)childViewControllerForStatusBarHidden { return self.topViewController; }
- (UIViewController *)childViewControllerForStatusBarStyle { return self.topViewController; }
- (UIViewController *)childViewControllerForHomeIndicatorAutoHidden { return self.topViewController; }
- (BOOL)shouldAutorotate { return [self.topViewController shouldAutorotate]; }
- (UIInterfaceOrientationMask)supportedInterfaceOrientations { return [self.topViewController supportedInterfaceOrientations]; }
@end

@interface DuoViewController : UIViewController <WKScriptMessageHandler, WKNavigationDelegate, WKUIDelegate, AVAudioPlayerDelegate>
@property (nonatomic, strong) WKWebView *web;
@property (nonatomic, strong) AVAudioRecorder *recorder;
@property (nonatomic, strong) NSURL *recordURL;
@property (nonatomic, strong) NSTimer *meterTimer;
@property (nonatomic, strong) AVAudioPlayer *keySound;
@property (nonatomic, strong) AVAudioPlayer *clickSound;
@property (nonatomic, strong) AVSpeechSynthesizer *voice;
@property (nonatomic, strong) AVAudioPlayer *replyPlayer;
@property (nonatomic, strong) NSMutableArray<NSString *> *replyLines;
@property (nonatomic) NSUInteger speechGeneration;
@property (nonatomic) BOOL synthesizingReply;
@property (nonatomic) BOOL soundEnabled;
@property (nonatomic) NSInteger hingeStatus;
@property (nonatomic, copy) NSDictionary *lastGeometry;
@property (nonatomic, assign) BOOL pageReady;
@property (nonatomic) BOOL toolbarEnabled;
@end

@implementation DuoViewController

- (void)loadView {
    DuoRootView *root = [DuoRootView new];
    root.backgroundColor = [UIColor colorWithRed:0.055 green:0.047 blue:0.102 alpha:1];
    WKWebViewConfiguration *config = [WKWebViewConfiguration new];
    WKUserContentController *ucc = [WKUserContentController new];
    [ucc addScriptMessageHandler:self name:@"duo"];
    NSString *bridgeURL = [NSBundle.mainBundle objectForInfoDictionaryKey:@"DuoDefaultBridgeURL"] ?: @"";
    NSString *bootstrap = [NSString stringWithFormat:@"window.duoDefaultHost = %@;", JSString(bridgeURL)];
    if (DuoWidgetDirectory()) bootstrap = [bootstrap stringByAppendingString:@"window.duoWidgetAvailable = true;"];
    [ucc addUserScript:[[WKUserScript alloc] initWithSource:bootstrap
                injectionTime:WKUserScriptInjectionTimeAtDocumentStart forMainFrameOnly:YES]];
    config.userContentController = ucc;
    config.allowsInlineMediaPlayback = YES;
    @try {
        [config.preferences setValue:@YES forKey:@"allowFileAccessFromFileURLs"];
        [config setValue:@YES forKey:@"allowUniversalAccessFromFileURLs"];
    } @catch (NSException *e) { /* private keys unavailable */ }

    WKWebView *web = [[WKWebView alloc] initWithFrame:CGRectZero configuration:config];
    web.opaque = NO;
    web.backgroundColor = [UIColor colorWithRed:0.055 green:0.047 blue:0.102 alpha:1];
    web.scrollView.backgroundColor = web.backgroundColor;
    web.scrollView.scrollEnabled = NO;
    web.scrollView.bounces = NO;
    web.scrollView.contentInsetAdjustmentBehavior = UIScrollViewContentInsetAdjustmentNever;
    web.navigationDelegate = self;
    web.UIDelegate = self;
    if ([web respondsToSelector:@selector(setInspectable:)]) {
        ((void (*)(id, SEL, BOOL))objc_msgSend)(web, @selector(setInspectable:), YES);
    }
    self.web = web;
    self.view = root;
    web.translatesAutoresizingMaskIntoConstraints = NO;
    [root addSubview:web];
    [NSLayoutConstraint activateConstraints:@[
        [web.leadingAnchor constraintEqualToAnchor:root.leadingAnchor],
        [web.trailingAnchor constraintEqualToAnchor:root.trailingAnchor],
        [web.topAnchor constraintEqualToAnchor:root.topAnchor],
        [web.bottomAnchor constraintEqualToAnchor:root.bottomAnchor],
    ]];
}

- (void)viewDidLoad {
    [super viewDidLoad];
    UIColor *cyan = [UIColor colorWithRed:0.369 green:0.949 blue:0.878 alpha:1];
    UIColor *amber = [UIColor colorWithRed:1 green:0.788 blue:0.302 alpha:1];
    UIBarButtonItem *sessions = [[UIBarButtonItem alloc] initWithImage:DuoToolbarImage(DuoToolbarChat, 9, cyan)
        style:UIBarButtonItemStylePlain target:self action:@selector(openToolbarSessions)];
    sessions.accessibilityLabel = @"切换会话";
    UIBarButtonItem *settings = [[UIBarButtonItem alloc] initWithImage:DuoToolbarImage(DuoToolbarBolt, 7, amber)
        style:UIBarButtonItemStylePlain target:self action:@selector(openToolbarSettings)];
    settings.accessibilityLabel = @"设置";
#if __has_include(<UIKit/UIHingeInteraction.h>)
    if (@available(iOS 27.1, *)) {
        sessions.axisBehavior = UIBarButtonItemAxisBehaviorVerticalPreferred;
        settings.axisBehavior = UIBarButtonItemAxisBehaviorVerticalPreferred;
    }
#endif
    self.toolbarItems = @[sessions, settings];
    NSURL *www = [[NSBundle mainBundle] URLForResource:@"www" withExtension:nil];
    NSURL *index = [www URLByAppendingPathComponent:@"index.html"];
    [self.web loadFileURL:index allowingReadAccessToURL:www];
    [self installHingeObserver];
    [[NSNotificationCenter defaultCenter] addObserver:self selector:@selector(appActive)
                                                 name:UIApplicationDidBecomeActiveNotification object:nil];
}

- (BOOL)isCoverDisplay {
#if __has_include(<UIKit/UIHingeInteraction.h>)
    if (@available(iOS 27.1, *)) return self.hingeStatus == UIHingeStatusClosed;
#endif
    return NO;
}

- (BOOL)prefersStatusBarHidden { return ![self isCoverDisplay]; }
- (UIStatusBarStyle)preferredStatusBarStyle { return UIStatusBarStyleLightContent; }
- (BOOL)prefersHomeIndicatorAutoHidden { return YES; }
- (BOOL)shouldAutorotate { return YES; }
- (UIInterfaceOrientationMask)supportedInterfaceOrientations { return UIInterfaceOrientationMaskAll; }

- (void)viewDidLayoutSubviews {
    [super viewDidLayoutSubviews];
    [self publishGeometry];
}

- (void)viewSafeAreaInsetsDidChange {
    [super viewSafeAreaInsetsDidChange];
    [self.view setNeedsLayout];
}

- (void)viewWillTransitionToSize:(CGSize)size withTransitionCoordinator:(id<UIViewControllerTransitionCoordinator>)coordinator {
    [super viewWillTransitionToSize:size withTransitionCoordinator:coordinator];
    __weak typeof(self) weakSelf = self;
    [coordinator animateAlongsideTransition:nil completion:^(__unused id<UIViewControllerTransitionCoordinatorContext> context) {
        [weakSelf.view setNeedsLayout];
        [weakSelf.view layoutIfNeeded];
        [weakSelf publishGeometry];
    }];
}

- (void)js:(NSString *)code {
    if (!self.pageReady) return;
    dispatch_async(dispatch_get_main_queue(), ^{ [self.web evaluateJavaScript:code completionHandler:nil]; });
}

- (void)appActive {
    [self.view setNeedsLayout];
    [self js:@"window.duoNative && duoNative.resume()"];
}

- (void)appInactive { [self stopFeedback]; }

- (void)openToolbarSessions { [self js:@"window.duoNative && duoNative.toolbarAction('slots')"]; }
- (void)openToolbarSettings { [self js:@"window.duoNative && duoNative.toolbarAction('settings')"]; }

- (void)updateSystemToolbar {
    BOOL show = self.toolbarEnabled && [self isCoverDisplay];
    UINavigationController *nav = self.navigationController;
    if (nav && nav.toolbarHidden == show) [nav setToolbarHidden:!show animated:NO];
}

#pragma mark - Bridge

- (void)userContentController:(WKUserContentController *)ucc didReceiveScriptMessage:(WKScriptMessage *)message {
    if (![message.body isKindOfClass:[NSDictionary class]]) return;
    NSDictionary *m = message.body;
    NSString *cmd = m[@"cmd"];
    if ([cmd isEqualToString:@"ready"]) {
        self.pageReady = YES;
        self.toolbarEnabled = [m[@"toolbar"] boolValue];
        [self updateSystemToolbar];
        [self setFeedbackEnabled:[m[@"sound"] boolValue]];
        self.lastGeometry = nil;
        [self publishGeometry];
    } else if ([cmd isEqualToString:@"toolbar"]) {
        self.toolbarEnabled = [m[@"enabled"] boolValue];
        [self updateSystemToolbar];
    } else if ([cmd isEqualToString:@"haptic"]) {
        [self haptic:m[@"style"]];
    } else if ([cmd isEqualToString:@"open"]) {
        NSURL *url = [NSURL URLWithString:m[@"url"] ?: @""];
        if (url && ([url.scheme isEqualToString:@"http"] || [url.scheme isEqualToString:@"https"])) {
            [[UIApplication sharedApplication] openURL:url options:@{} completionHandler:nil];
        }
    } else if ([cmd isEqualToString:@"recStart"]) {
        [self startRecording];
    } else if ([cmd isEqualToString:@"recStop"]) {
        [self stopRecording];
    } else if ([cmd isEqualToString:@"sound"]) {
        [self setFeedbackEnabled:[m[@"enabled"] boolValue]];
    } else if ([cmd isEqualToString:@"beep"]) {
        [self playFeedback:[m[@"style"] isEqual:@"key"]];
    } else if ([cmd isEqualToString:@"speak"] && [m[@"text"] isKindOfClass:NSString.class]) {
        [self speakReply:m[@"text"]];
    } else if (message.frameInfo.isMainFrame && message.frameInfo.request.URL.isFileURL) {
        if ([cmd isEqualToString:@"widgetSnapshot"]) [self publishWidget:m[@"data"] file:@"session.json"];
        else if ([cmd isEqualToString:@"widgetAccess"]) [self publishWidget:m[@"data"] file:@"access.json"];
    }
}

- (void)publishWidget:(id)value file:(NSString *)file {
    if (![value isKindOfClass:NSDictionary.class]) return;
    NSURL *target = [DuoWidgetDirectory() URLByAppendingPathComponent:file];
    if (!target) return;
    NSData *bytes = [NSJSONSerialization dataWithJSONObject:value options:NSJSONWritingSortedKeys error:nil];
    if (!bytes.length || bytes.length > 8192 || [bytes isEqualToData:[NSData dataWithContentsOfURL:target]]) return;
    if ([bytes writeToURL:target options:NSDataWritingAtomic error:nil]) {
        Class reload = NSClassFromString(@"DuoWidgetReload");
        SEL command = NSSelectorFromString(@"reload");
        if ([reload respondsToSelector:command]) ((void (*)(id, SEL))objc_msgSend)(reload, command);
    }
}

- (void)haptic:(NSString *)style {
    if ([style isEqualToString:@"success"]) {
        [[UINotificationFeedbackGenerator new] notificationOccurred:UINotificationFeedbackTypeSuccess];
        return;
    }
    UIImpactFeedbackStyle s = UIImpactFeedbackStyleLight;
    if ([style isEqualToString:@"medium"]) s = UIImpactFeedbackStyleMedium;
    else if ([style isEqualToString:@"heavy"]) s = UIImpactFeedbackStyleHeavy;
    UIImpactFeedbackGenerator *g = [[UIImpactFeedbackGenerator alloc] initWithStyle:s];
    [g impactOccurred];
}

#pragma mark - Arcade audio

static NSMutableData *DuoWaveHeader(uint32_t rate, uint32_t bytes) {
    const struct {
        char riff[4]; uint32_t size; char wave[4]; char fmt[4];
        uint32_t fmtSize; uint16_t format, channels; uint32_t rate, byteRate;
        uint16_t blockAlign, bits; char data[4]; uint32_t dataSize;
    } header = {"RIFF", 36 + bytes, "WAVE", "fmt ", 16, 1, 1, rate, rate * 2, 2, 16, "data", bytes};
    return [NSMutableData dataWithBytes:&header length:sizeof(header)];
}

static AVAudioPlayer *DuoTone(BOOL key) {
    const uint32_t rate = 22050, count = key ? 850 : 1550;
    NSMutableData *wav = DuoWaveHeader(rate, count * sizeof(int16_t));
    double phase = 0;
    for (uint32_t i = 0; i < count; i++) {
        double progress = (double)i / count;
        double frequency = key ? 640 : (progress < 0.45 ? 440 : 880);
        phase += frequency / rate;
        double envelope = MIN(i / 36.0, 1.0) * (1.0 - progress);
        int16_t sample = (int16_t)((phase - floor(phase) < 0.25 ? 1 : -1) * 3500 * envelope);
        [wav appendBytes:&sample length:sizeof(sample)];
    }
    AVAudioPlayer *player = [[AVAudioPlayer alloc] initWithData:wav error:nil];
    [player prepareToPlay];
    return player;
}

- (void)setFeedbackEnabled:(BOOL)enabled {
    self.soundEnabled = enabled;
    if (!enabled) { [self stopFeedback]; return; }
    if (!self.recorder) [self setAmbientAudio];
}

- (void)setAmbientAudio {
    [[AVAudioSession sharedInstance] setCategory:AVAudioSessionCategoryAmbient error:nil];
}

- (void)stopFeedback {
    [self.keySound stop];
    [self.clickSound stop];
    self.speechGeneration++;
    [self.replyLines removeAllObjects];
    [self.replyPlayer stop];
    self.replyPlayer = nil;
    [self.voice stopSpeakingAtBoundary:AVSpeechBoundaryImmediate];
    self.voice = nil;
    self.synthesizingReply = NO;
}

- (void)playFeedback:(BOOL)key {
    if (!self.soundEnabled || self.recorder || self.view.window.windowScene.activationState != UISceneActivationStateForegroundActive) return;
    if (!self.keySound) self.keySound = DuoTone(YES);
    if (!self.clickSound) self.clickSound = DuoTone(NO);
    AVAudioPlayer *player = key ? self.keySound : self.clickSound;
    player.currentTime = 0;
    [player play];
}

- (void)speakReply:(NSString *)text {
    if (![self canPlayReply] || !text.length) return;
    if (!self.replyLines) self.replyLines = [NSMutableArray array];
    NSCharacterSet *sentenceEnd = [NSCharacterSet characterSetWithCharactersInString:@"。？！；.!?;\n"];
    for (NSUInteger start = 0; start < text.length;) {
        NSUInteger end = MIN(text.length, start + 180);
        if (end < text.length) {
            NSRange tail = NSMakeRange(start + 48, end - start - 48);
            NSRange pause = [text rangeOfCharacterFromSet:sentenceEnd options:NSBackwardsSearch range:tail];
            end = pause.location != NSNotFound ? NSMaxRange(pause) :
                NSMaxRange([text rangeOfComposedCharacterSequenceAtIndex:end - 1]);
        }
        NSString *line = [[text substringWithRange:NSMakeRange(start, end - start)]
            stringByTrimmingCharactersInSet:NSCharacterSet.whitespaceAndNewlineCharacterSet];
        if (line.length) [self.replyLines addObject:line];
        start = end;
    }
    [self playNextReplyLine];
}

- (BOOL)canPlayReply {
    return self.soundEnabled && !self.recorder &&
        self.view.window.windowScene.activationState == UISceneActivationStateForegroundActive;
}

- (void)playNextReplyLine {
    if (![self canPlayReply] || self.synthesizingReply || self.replyPlayer || !self.replyLines.count) return;
    self.synthesizingReply = YES;
    NSString *text = self.replyLines.firstObject;
    [self.replyLines removeObjectAtIndex:0];
    if (!self.voice) self.voice = [AVSpeechSynthesizer new];
    AVSpeechUtterance *line = [AVSpeechUtterance speechUtteranceWithString:text];
    BOOL chinese = [text rangeOfString:@"[\\u3400-\\u9FFF]" options:NSRegularExpressionSearch].location != NSNotFound;
    line.voice = [AVSpeechSynthesisVoice voiceWithLanguage:chinese ? @"zh-CN" : @"en-US"];
    line.pitchMultiplier = 0.65f;
    line.rate = AVSpeechUtteranceDefaultSpeechRate * 0.91f;

    NSUInteger generation = self.speechGeneration;
    __weak typeof(self) weakSelf = self;
    NSMutableData *samples = [NSMutableData data];
    __block DuoRobotAudio effect;
    __block AVAudioConverter *converter = nil;
    __block uint32_t rate = 0;
    __block BOOL finished = NO;
    [self.voice writeUtterance:line toBufferCallback:^(AVAudioBuffer *buffer) {
        if (finished || ![buffer isKindOfClass:AVAudioPCMBuffer.class]) return;
        AVAudioPCMBuffer *pcm = (AVAudioPCMBuffer *)buffer;
        if (!pcm.frameLength) {
            finished = YES;
            dispatch_async(dispatch_get_main_queue(), ^{
                [weakSelf playRenderedReply:samples rate:rate generation:generation];
            });
            return;
        }
        if (!rate) {
            rate = (uint32_t)pcm.format.sampleRate;
            if (!rate) return;
            DuoRobotAudioInit(&effect, rate);
            if (!pcm.floatChannelData || pcm.format.isInterleaved || pcm.format.channelCount != 1) {
                AVAudioFormat *mono = [[AVAudioFormat alloc] initStandardFormatWithSampleRate:rate channels:1];
                converter = [[AVAudioConverter alloc] initFromFormat:pcm.format toFormat:mono];
            }
        }
        if (converter) {
            AVAudioPCMBuffer *output = [[AVAudioPCMBuffer alloc] initWithPCMFormat:converter.outputFormat
                                                                  frameCapacity:pcm.frameLength];
            if (![converter convertToBuffer:output fromBuffer:pcm error:nil]) return;
            pcm = output;
        }
        if (!pcm.floatChannelData || pcm.format.isInterleaved || pcm.format.channelCount != 1) return;
        NSUInteger start = samples.length;
        [samples increaseLengthBy:pcm.frameLength * sizeof(int16_t)];
        DuoRobotAudioProcess(&effect, pcm.floatChannelData[0], (int16_t *)((uint8_t *)samples.mutableBytes + start),
                             pcm.frameLength);
    }];
}

- (void)playRenderedReply:(NSData *)samples rate:(uint32_t)rate generation:(NSUInteger)generation {
    if (generation != self.speechGeneration) return;
    self.synthesizingReply = NO;
    if (![self canPlayReply]) return;
    if (samples.length && rate) {
        NSMutableData *wave = DuoWaveHeader(rate, (uint32_t)samples.length);
        [wave appendData:samples];
        self.replyPlayer = [[AVAudioPlayer alloc] initWithData:wave error:nil];
        self.replyPlayer.delegate = self;
        if ([self.replyPlayer play]) return;
        self.replyPlayer = nil;
    }
    [self playNextReplyLine];
}

- (void)audioPlayerDidFinishPlaying:(AVAudioPlayer *)player successfully:(BOOL)success {
    dispatch_async(dispatch_get_main_queue(), ^{
        if (player != self.replyPlayer) return;
        self.replyPlayer = nil;
        [self playNextReplyLine];
    });
}

#pragma mark - Links open outside the app

- (void)webView:(WKWebView *)webView decidePolicyForNavigationAction:(WKNavigationAction *)action
decisionHandler:(void (^)(WKNavigationActionPolicy))decisionHandler {
    NSURL *url = action.request.URL;
    if (url.isFileURL || [url.scheme isEqualToString:@"about"]) { decisionHandler(WKNavigationActionPolicyAllow); return; }
    if (action.targetFrame && !action.targetFrame.isMainFrame) { decisionHandler(WKNavigationActionPolicyAllow); return; }
    [[UIApplication sharedApplication] openURL:url options:@{} completionHandler:nil];
    decisionHandler(WKNavigationActionPolicyCancel);
}

- (WKWebView *)webView:(WKWebView *)webView createWebViewWithConfiguration:(WKWebViewConfiguration *)c
   forNavigationAction:(WKNavigationAction *)action windowFeatures:(WKWindowFeatures *)f {
    if (action.request.URL) [[UIApplication sharedApplication] openURL:action.request.URL options:@{} completionHandler:nil];
    return nil;
}

#pragma mark - Voice capture (16 kHz mono PCM, only when the Y key is held)

- (void)startRecording {
    [self stopFeedback];
    AVAudioSession *session = [AVAudioSession sharedInstance];
    [session requestRecordPermission:^(BOOL granted) {
        dispatch_async(dispatch_get_main_queue(), ^{
            if (!granted) { [self js:@"duoNative.rec({error:'没有麦克风权限，可在 设置 > 贾维斯 中打开'})"]; return; }
            NSError *err = nil;
            [session setCategory:AVAudioSessionCategoryPlayAndRecord
                     withOptions:AVAudioSessionCategoryOptionDefaultToSpeaker | AVAudioSessionCategoryOptionAllowBluetooth error:&err];
            [session setActive:YES error:&err];
            self.recordURL = [NSURL fileURLWithPath:[NSTemporaryDirectory() stringByAppendingPathComponent:@"duo-voice.wav"]];
            NSDictionary *settings = @{
                AVFormatIDKey: @(kAudioFormatLinearPCM), AVSampleRateKey: @16000.0, AVNumberOfChannelsKey: @1,
                AVLinearPCMBitDepthKey: @16, AVLinearPCMIsFloatKey: @NO, AVLinearPCMIsBigEndianKey: @NO,
            };
            self.recorder = [[AVAudioRecorder alloc] initWithURL:self.recordURL settings:settings error:&err];
            if (!self.recorder || err) { [self js:@"duoNative.rec({error:'无法开始录音'})"]; return; }
            self.recorder.meteringEnabled = YES;
            [self.recorder recordForDuration:45];
            [self.meterTimer invalidate];
            self.meterTimer = [NSTimer scheduledTimerWithTimeInterval:0.1 repeats:YES block:^(NSTimer *t) {
                [self.recorder updateMeters];
                float db = [self.recorder averagePowerForChannel:0];
                double level = MAX(0.0, MIN(1.0, (db + 50.0) / 50.0));
                [self js:[NSString stringWithFormat:@"duoNative.level(%.3f)", level]];
            }];
        });
    }];
}

- (void)stopRecording {
    [self.meterTimer invalidate];
    self.meterTimer = nil;
    if (!self.recorder) { [self js:@"duoNative.rec({error:'没有录到声音'})"]; return; }
    [self.recorder stop];
    self.recorder = nil;
    [[AVAudioSession sharedInstance] setActive:NO withOptions:AVAudioSessionSetActiveOptionNotifyOthersOnDeactivation error:nil];
    if (self.soundEnabled) [self setAmbientAudio];
    NSData *wav = [NSData dataWithContentsOfURL:self.recordURL];
    [[NSFileManager defaultManager] removeItemAtURL:self.recordURL error:nil];
    NSData *pcm = [self pcmFromWav:wav];
    if (pcm.length < 3200) { [self js:@"duoNative.rec({error:'说话时间太短'})"]; return; }
    NSString *b64 = [pcm base64EncodedStringWithOptions:0];
    [self js:[NSString stringWithFormat:@"duoNative.rec(%@)", JSString(@{@"b64": b64})]];
}

- (NSData *)pcmFromWav:(NSData *)wav {
    const uint8_t *b = wav.bytes;
    NSUInteger n = wav.length, i = 12;
    while (i + 8 <= n) {
        uint32_t size = b[i + 4] | (b[i + 5] << 8) | (b[i + 6] << 16) | ((uint32_t)b[i + 7] << 24);
        if (memcmp(b + i, "data", 4) == 0) {
            NSUInteger len = MIN((NSUInteger)size, n - i - 8);
            return [wav subdataWithRange:NSMakeRange(i + 8, len)];
        }
        i += 8 + size + (size & 1);
    }
    return n > 44 ? [wav subdataWithRange:NSMakeRange(44, n - 44)] : [NSData data];
}

#pragma mark - Display geometry

- (void)installHingeObserver {
#if __has_include(<UIKit/UIHingeInteraction.h>)
    if (@available(iOS 27.1, *)) {
        __weak typeof(self) weakSelf = self;
        [self.view addInteraction:[[UIHingeInteraction alloc] initWithUpdateHandler:
            ^(__unused UIHingeInteraction *interaction, UIHingeInteractionUpdate *update) {
                DuoViewController *controller = weakSelf;
                BOOL wasCoverDisplay = [controller isCoverDisplay];
                controller.hingeStatus = update.hinge.status;
                if (wasCoverDisplay != [controller isCoverDisplay]) {
                    UIViewController *statusController = controller.navigationController ?: controller;
                    [statusController setNeedsStatusBarAppearanceUpdate];
                }
                [controller updateSystemToolbar];
                [controller.view setNeedsUpdateConstraints];
                [controller.view setNeedsLayout];
            }]];
    }
#endif
}

- (void)publishGeometry {
    if (!self.pageReady || !self.view.window) return;
    CGRect bounds = self.view.bounds;
    CGFloat width = CGRectGetWidth(bounds), height = CGRectGetHeight(bounds);
    if (width <= 0 || height <= 0) return;
    NSString *posture = @"unknown";
    NSDictionary *hinge = nil;
    NSMutableArray *occlusions = nil;
#if __has_include(<UIKit/UIHingeInteraction.h>)
    if (@available(iOS 27.1, *)) {
        occlusions = [NSMutableArray array];
        for (UIViewReservedRegion *region in [self.view reservedRegionsOfKind:UIViewReservedRegionKind.occlusionRegionKind]) {
            CGRect frame = CGRectIntersection(bounds, region.frame);
            if (!CGRectIsNull(frame)) {
                [occlusions addObject:@{@"left": @(CGRectGetMinX(frame)), @"right": @(CGRectGetMaxX(frame)),
                                        @"top": @(CGRectGetMinY(frame)), @"bottom": @(CGRectGetMaxY(frame))}];
            }
        }
        switch (self.hingeStatus) {
            case UIHingeStatusClosed: posture = @"closed"; break;
            case UIHingeStatusPartiallyOpen: posture = @"half"; break;
            case UIHingeStatusFullyOpen: posture = @"flat"; break;
        }
        if (self.hingeStatus != UIHingeStatusClosed) {
            for (UIViewReservedRegion *region in [self.view reservedRegionsOfKind:UIViewReservedRegionKind.divisionRegionKind
                    options:UIViewReservedRegionQueryOptionsIncludeInactive]) {
                CGRect frame = CGRectIntersection(bounds, region.frame);
                if (CGRectIsNull(frame)) continue;
                BOOL horizontal = CGRectGetWidth(frame) >= width * 0.5 && CGRectGetWidth(frame) > CGRectGetHeight(frame);
                BOOL vertical = CGRectGetHeight(frame) >= height * 0.5 && CGRectGetHeight(frame) > CGRectGetWidth(frame);
                if (!horizontal && !vertical) continue;
                CGFloat start = horizontal ? CGRectGetMinY(frame) / height : CGRectGetMinX(frame) / width;
                CGFloat end = horizontal ? CGRectGetMaxY(frame) / height : CGRectGetMaxX(frame) / width;
                if (start < 0.2 || end > 0.8) continue;
                hinge = @{@"axis": horizontal ? @"horizontal" : @"vertical", @"start": @(start),
                          @"end": @(end), @"active": @(region.isActive)};
                break;
            }
        }
    }
#endif
    UIEdgeInsets safe = self.view.safeAreaInsets;
    NSDictionary *geometry = @{
        @"width": @(width), @"height": @(height), @"posture": posture, @"division": hinge ?: (id)NSNull.null,
        @"occlusions": occlusions ?: (id)NSNull.null,
        @"insets": @{@"top": @(safe.top), @"right": @(safe.right), @"bottom": @(safe.bottom), @"left": @(safe.left)},
    };
    if ([geometry isEqualToDictionary:self.lastGeometry]) return;
    self.lastGeometry = geometry;
    [self js:[NSString stringWithFormat:@"window.duoNative && duoNative.geometry(%@)", JSString(geometry)]];
}

@end

@interface DuoSceneDelegate : UIResponder <UIWindowSceneDelegate>
@property (nonatomic, strong) UIWindow *window;
@end

@implementation DuoSceneDelegate
- (void)scene:(UIScene *)scene willConnectToSession:(UISceneSession *)session options:(UISceneConnectionOptions *)options {
    if (![scene isKindOfClass:UIWindowScene.class]) return;
    self.window = [[UIWindow alloc] initWithWindowScene:(UIWindowScene *)scene];
    self.window.backgroundColor = [UIColor colorWithRed:0.055 green:0.047 blue:0.102 alpha:1];
    DuoNavigationController *nav = [[DuoNavigationController alloc] initWithRootViewController:[DuoViewController new]];
    nav.navigationBarHidden = YES;
    nav.toolbarHidden = YES;
    self.window.rootViewController = nav;
    [self.window makeKeyAndVisible];
}
- (void)sceneDidBecomeActive:(UIScene *)scene { UIApplication.sharedApplication.idleTimerDisabled = YES; }
- (void)sceneWillResignActive:(UIScene *)scene {
    UIApplication.sharedApplication.idleTimerDisabled = NO;
    DuoNavigationController *nav = (DuoNavigationController *)self.window.rootViewController;
    [(DuoViewController *)nav.topViewController appInactive];
}
@end

@interface DuoAppDelegate : UIResponder <UIApplicationDelegate>
@end
@implementation DuoAppDelegate
@end

int main(int argc, char *argv[]) {
    @autoreleasepool {
        return UIApplicationMain(argc, argv, nil, NSStringFromClass([DuoAppDelegate class]));
    }
}
