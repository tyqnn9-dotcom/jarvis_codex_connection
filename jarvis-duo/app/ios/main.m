// JARVIS // DUO — native shell for iPhone Duo.
// A thin WKWebView host: bundled pixel UI, hinge posture, haptics, 16 kHz voice capture.
#import <UIKit/UIKit.h>
#import <WebKit/WebKit.h>
#import <AVFoundation/AVFoundation.h>
#import <PhotosUI/PhotosUI.h>
#import <CoreMotion/CoreMotion.h>
#import <objc/runtime.h>
#import <objc/message.h>
#include "robot_audio.h"
#import "dual_camera.h"
#if __has_include(<UIKit/UIHingeInteraction.h>)
#import <UIKit/UIHingeInteraction.h>
#import <UIKit/UIViewReservedRegion.h>
#endif

static NSString *JSString(id obj) {
    NSData *d = [NSJSONSerialization dataWithJSONObject:obj options:NSJSONWritingFragmentsAllowed error:nil];
    return d ? [[NSString alloc] initWithData:d encoding:NSUTF8StringEncoding] : @"null";
}

static BOOL DuoPopBookID(NSString *value) {
    return [value isKindOfClass:NSString.class] && value.length == 32 &&
        [value rangeOfCharacterFromSet:[[NSCharacterSet characterSetWithCharactersInString:@"0123456789abcdef"] invertedSet]].location == NSNotFound;
}

static NSURL *DuoPopBookStore(void) {
    return [[NSFileManager.defaultManager URLsForDirectory:NSApplicationSupportDirectory inDomains:NSUserDomainMask].firstObject
            URLByAppendingPathComponent:@"DuoPopBooks" isDirectory:YES];
}

static NSString *DuoPhotoJPEG(UIImage *image) {
    CGFloat edge = MAX(image.size.width, image.size.height);
    if (!image || edge <= 0) return nil;
    CGFloat scale = MIN(1, 1600 / edge);
    CGSize size = CGSizeMake(MAX(1, round(image.size.width * scale)), MAX(1, round(image.size.height * scale)));
    UIGraphicsImageRendererFormat *format = [UIGraphicsImageRendererFormat defaultFormat];
    format.scale = 1;
    format.opaque = YES;
    UIGraphicsImageRenderer *renderer = [[UIGraphicsImageRenderer alloc] initWithSize:size format:format];
    NSData *jpeg = [renderer JPEGDataWithCompressionQuality:0.86 actions:^(__unused UIGraphicsImageRendererContext *context) {
        CGRect rect = (CGRect){CGPointZero, size};
        [UIColor.whiteColor setFill];
        UIRectFill(rect);
        [image drawInRect:rect];
    }];
    return [jpeg base64EncodedStringWithOptions:0];
}

@interface DuoPopBookImages : NSObject <WKURLSchemeHandler>
@end

@implementation DuoPopBookImages
- (void)webView:(WKWebView *)webView startURLSchemeTask:(id<WKURLSchemeTask>)task {
    NSURL *url = task.request.URL;
    NSString *job = url.host;
    NSString *name = url.lastPathComponent;
    BOOL atlas = [url.path isEqualToString:@"/atlas.webp"];
    BOOL cover = [url.path isEqualToString:@"/cover.jpg"];
    NSData *data = DuoPopBookID(job) && (atlas || cover)
        ? [NSData dataWithContentsOfURL:[[DuoPopBookStore() URLByAppendingPathComponent:job isDirectory:YES]
                                        URLByAppendingPathComponent:name]] : nil;
    if (!data.length) {
        [task didFailWithError:[NSError errorWithDomain:NSURLErrorDomain code:NSURLErrorFileDoesNotExist userInfo:nil]];
        return;
    }
    NSURLResponse *response = [[NSURLResponse alloc] initWithURL:url MIMEType:atlas ? @"image/webp" : @"image/jpeg"
                                          expectedContentLength:data.length textEncodingName:nil];
    [task didReceiveResponse:response];
    [task didReceiveData:data];
    [task didFinish];
}
- (void)webView:(WKWebView *)webView stopURLSchemeTask:(id<WKURLSchemeTask>)task {}
@end

static BOOL DuoAssetGameID(NSString *value) {
    if (![value isKindOfClass:NSString.class] || value.length == 0 || value.length > 48) return NO;
    NSCharacterSet *bad = [[NSCharacterSet characterSetWithCharactersInString:@"abcdefghijklmnopqrstuvwxyz0123456789-"] invertedSet];
    return [value rangeOfCharacterFromSet:bad].location == NSNotFound;
}

static BOOL DuoAssetSafeRelPath(NSString *path) {
    if (![path isKindOfClass:NSString.class] || path.length == 0 || path.length > 180) return NO;
    if ([path hasPrefix:@"/"] || [path hasSuffix:@"/"] ||
        [path rangeOfString:@".."].location != NSNotFound ||
        [path rangeOfString:@"//"].location != NSNotFound ||
        [path rangeOfString:@"\\"].location != NSNotFound) return NO;
    NSCharacterSet *bad = [[NSCharacterSet characterSetWithCharactersInString:@"abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789._/-"] invertedSet];
    if ([path rangeOfCharacterFromSet:bad].location != NSNotFound) return NO;
    NSArray<NSString *> *parts = [path componentsSeparatedByString:@"/"];
    if (parts.count > 3) return NO;
    for (NSString *seg in parts) {
        if (seg.length == 0 || [seg isEqualToString:@"."] || [seg isEqualToString:@".."]) return NO;
    }
    NSString *ext = path.pathExtension.lowercaseString;
    NSSet *allowed = [NSSet setWithObjects:@"webp", @"png", @"jpg", @"jpeg", @"wav", @"mp3", @"ogg", @"m4a", @"json", nil];
    return [allowed containsObject:ext];
}

static BOOL DuoAssetValidateData(NSData *data, NSString *ext) {
    if (!data.length || data.length > 15 * 1024 * 1024) return NO;
    const uint8_t *b = (const uint8_t *)data.bytes;
    NSString *lower = ext.lowercaseString;
    if ([lower isEqualToString:@"webp"]) {
        return data.length >= 16 && memcmp(b, "RIFF", 4) == 0 && memcmp(b + 8, "WEBP", 4) == 0;
    }
    if ([lower isEqualToString:@"png"]) {
        return data.length >= 8 && b[0] == 0x89 && b[1] == 0x50 && b[2] == 0x4E && b[3] == 0x47;
    }
    if ([lower isEqualToString:@"jpg"] || [lower isEqualToString:@"jpeg"]) {
        return data.length >= 4 && b[0] == 0xFF && b[1] == 0xD8;
    }
    if ([lower isEqualToString:@"wav"]) {
        return data.length >= 44 && memcmp(b, "RIFF", 4) == 0 && memcmp(b + 8, "WAVE", 4) == 0;
    }
    if ([lower isEqualToString:@"json"]) {
        return [NSJSONSerialization JSONObjectWithData:data options:0 error:nil] != nil;
    }
    return data.length >= 4;
}

static NSURL *DuoGameAssetStore(NSString *gameID) {
    NSURL *base = [[NSFileManager.defaultManager URLsForDirectory:NSApplicationSupportDirectory inDomains:NSUserDomainMask].firstObject
                   URLByAppendingPathComponent:@"DuoGameAssets" isDirectory:YES];
    return [[base URLByAppendingPathComponent:gameID isDirectory:YES] URLByStandardizingPath];
}

static NSString *DuoAssetMimeType(NSString *ext) {
    NSString *lower = ext.lowercaseString;
    if ([lower isEqualToString:@"webp"]) return @"image/webp";
    if ([lower isEqualToString:@"png"]) return @"image/png";
    if ([lower isEqualToString:@"jpg"] || [lower isEqualToString:@"jpeg"]) return @"image/jpeg";
    if ([lower isEqualToString:@"wav"]) return @"audio/wav";
    if ([lower isEqualToString:@"mp3"]) return @"audio/mpeg";
    if ([lower isEqualToString:@"ogg"]) return @"audio/ogg";
    if ([lower isEqualToString:@"m4a"]) return @"audio/mp4";
    if ([lower isEqualToString:@"json"]) return @"application/json";
    if ([lower isEqualToString:@"svg"]) return @"image/svg+xml";
    return @"application/octet-stream";
}

@interface DuoGameAssets : NSObject <WKURLSchemeHandler>
@end

@implementation DuoGameAssets
- (void)webView:(WKWebView *)webView startURLSchemeTask:(id<WKURLSchemeTask>)task {
    NSURL *url = task.request.URL;
    NSString *gameID = url.host;
    NSString *rawPath = url.path ?: @"";
    if ([rawPath hasPrefix:@"/"]) rawPath = [rawPath substringFromIndex:1];
    NSData *data = nil;
    NSString *mime = @"application/octet-stream";
    BOOL fromOverlay = NO;
    if (DuoAssetGameID(gameID) && DuoAssetSafeRelPath(rawPath)) {
        NSFileManager *fm = NSFileManager.defaultManager;
        // 1. Check writable OTA Asset Overlay in Application Support first!
        NSURL *ovRoot = DuoGameAssetStore(gameID);
        NSURL *ovFile = [[ovRoot URLByAppendingPathComponent:rawPath isDirectory:NO] URLByStandardizingPath];
        NSString *ovPrefix = [ovRoot.path hasSuffix:@"/"] ? ovRoot.path : [ovRoot.path stringByAppendingString:@"/"];
        BOOL isDir = NO;
        if ([ovFile.path hasPrefix:ovPrefix] && [fm fileExistsAtPath:ovFile.path isDirectory:&isDir] && !isDir) {
            data = [NSData dataWithContentsOfURL:ovFile];
            mime = DuoAssetMimeType(ovFile.pathExtension);
            fromOverlay = YES;
        }
        // 2. Fallback to bundled read-only www/games/<id>-assets/
        if (!data.length) {
            NSURL *www = [[NSBundle mainBundle] URLForResource:@"www" withExtension:nil];
            NSURL *root = [[[www URLByAppendingPathComponent:@"games" isDirectory:YES]
                            URLByAppendingPathComponent:[gameID stringByAppendingString:@"-assets"] isDirectory:YES]
                           URLByStandardizingPath];
            NSURL *file = [[root URLByAppendingPathComponent:rawPath isDirectory:NO] URLByStandardizingPath];
            NSString *rootPrefix = [root.path hasSuffix:@"/"] ? root.path : [root.path stringByAppendingString:@"/"];
            isDir = NO;
            if ([file.path hasPrefix:rootPrefix] && [fm fileExistsAtPath:file.path isDirectory:&isDir] && !isDir) {
                data = [NSData dataWithContentsOfURL:file];
                mime = DuoAssetMimeType(file.pathExtension);
            }
        }
    }
    if (!data.length) {
        [task didFailWithError:[NSError errorWithDomain:NSURLErrorDomain code:NSURLErrorFileDoesNotExist userInfo:nil]];
        return;
    }
    NSDictionary *headers = @{
        @"Content-Type": mime,
        @"Content-Length": [NSString stringWithFormat:@"%lu", (unsigned long)data.length],
        @"Access-Control-Allow-Origin": @"*",
        @"Cache-Control": fromOverlay ? @"no-cache" : @"public, max-age=31536000"
    };
    NSHTTPURLResponse *response = [[NSHTTPURLResponse alloc] initWithURL:url statusCode:200
                                                             HTTPVersion:@"HTTP/1.1" headerFields:headers];
    [task didReceiveResponse:response];
    [task didReceiveData:data];
    [task didFinish];
}
- (void)webView:(WKWebView *)webView stopURLSchemeTask:(id<WKURLSchemeTask>)task {}
@end

static NSString *const DuoAudioInputKey = @"DuoPreferredAudioInput";
static const AVAudioSessionCategoryOptions DuoRecordingOptions = AVAudioSessionCategoryOptionAllowBluetooth;

static AVAudioSessionPortDescription *DuoFindAudioInput(NSArray<AVAudioSessionPortDescription *> *inputs, NSString *uid) {
    for (AVAudioSessionPortDescription *port in inputs) {
        if ([port.UID isEqualToString:uid]) return port;
    }
    return nil;
}

static NSString *DuoAudioInputName(AVAudioSessionPortDescription *port) {
    return [port.portType isEqualToString:AVAudioSessionPortBuiltInMic] ? @"iPhone 内置麦克风" : port.portName;
}

// Match the chat and bolt sprites used by the arcade interface.
static const char *const DuoToolbarChat[9] = {
    "kkkkkkkkk", "kccccccck", "kckkkkkck", "kccccccck", "kckkkccck", "kccccccck", "kkkkkkkkk", "..kk.....", ".k......."
};
static const char *const DuoToolbarBolt[9] = {
    "....kkk", "...kyyk", "..kyyk.", ".kyyyk.", "kkkyyk.", "..kyk..", ".kyk...", ".kk....", "k......"
};
static const char *const DuoToolbarCartridge[9] = {
    "kkkkkkkkk", "kccccccck", "kckkkkkck", "kccccccck", "kccccccck", "kkkkkkkkk", "kykykykyk", "kykykykyk", "kkkkkkkkk"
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

static UIImage *DuoQuotaImage(NSInteger percent) {
    const CGSize size = {30, 27};
    UIColor *active = [UIColor colorWithRed:1 green:0.788 blue:0.302 alpha:1];
    UIColor *inactive = [UIColor colorWithRed:0.53 green:0.50 blue:0.66 alpha:1];
    NSString *label = percent < 0 ? @"–" : [NSString stringWithFormat:@"%ld%%", (long)percent];
    NSDictionary *attributes = @{NSFontAttributeName: [UIFont monospacedDigitSystemFontOfSize:10 weight:UIFontWeightBold],
                                  NSForegroundColorAttributeName: percent < 0 ? inactive : active};
    UIGraphicsImageRenderer *renderer = [[UIGraphicsImageRenderer alloc] initWithSize:size];
    UIImage *image = [renderer imageWithActions:^(__unused UIGraphicsImageRendererContext *context) {
        const CGFloat heights[] = {4, 7, 10, 13};
        for (NSUInteger i = 0; i < 4; i++) {
            CGFloat x = 4 + i * 6, height = heights[i];
            [inactive setFill];
            UIRectFill(CGRectMake(x, 13 - height, 4, height));
            CGFloat fill = round(height * MIN(1.0, MAX(0.0, (percent - (NSInteger)i * 25) / 25.0)));
            [active setFill];
            UIRectFill(CGRectMake(x, 13 - fill, 4, fill));
        }
        CGSize labelSize = [label sizeWithAttributes:attributes];
        [label drawAtPoint:CGPointMake(round((size.width - labelSize.width) / 2), 14) withAttributes:attributes];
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

@interface DuoViewController : UIViewController <WKScriptMessageHandler, WKNavigationDelegate, WKUIDelegate, AVAudioPlayerDelegate, PHPickerViewControllerDelegate>
@property (nonatomic, strong) WKWebView *web;
@property (nonatomic, strong) AVAudioRecorder *recorder;
@property (nonatomic) NSUInteger recordingGeneration;
@property (nonatomic, strong) NSURL *recordURL;
@property (nonatomic, strong) NSTimer *meterTimer;
@property (nonatomic, strong) AVAudioPlayer *keySound;
@property (nonatomic, strong) AVAudioPlayer *clickSound;
@property (nonatomic, strong) AVAudioPlayer *paperSound;
@property (nonatomic, strong) NSMutableDictionary<NSString *, AVAudioPlayer *> *paperClips;
@property (nonatomic, strong) AVAudioPlayer *paperPageLoop;
@property (nonatomic, strong) NSTimer *paperPageTimer;
@property (nonatomic, strong) AVSpeechSynthesizer *voice;
@property (nonatomic, strong) AVAudioPlayer *replyPlayer;
@property (nonatomic, strong) NSMutableArray<NSString *> *replyLines;
@property (nonatomic) NSUInteger speechGeneration;
@property (nonatomic) BOOL synthesizingReply;
@property (nonatomic) BOOL soundEnabled;
@property (nonatomic) NSInteger hingeStatus;
@property (nonatomic) CGFloat hingeAngle;
@property (nonatomic) BOOL hingeAvailable;
@property (nonatomic) BOOL popWatching;
@property (nonatomic, strong) NSNumber *photoRequest;
@property (nonatomic, strong) CMMotionManager *paperMotion;
@property (nonatomic, copy) NSDictionary *lastGeometry;
@property (nonatomic, copy) NSDictionary *lastPopHinge;
@property (nonatomic, assign) BOOL pageReady;
@property (nonatomic) BOOL toolbarEnabled;
@property (nonatomic) BOOL popViewerOpen;
@property (nonatomic, strong) DuoDualCamera *dualCamera;
@property (nonatomic) BOOL dockOnDisplay;
@property (nonatomic, strong) UIBarButtonItem *quotaItem;
@property (nonatomic) NSInteger dockQuota;
@property (nonatomic, copy) NSString *dockQuotaWindow;
@end

@implementation DuoViewController

- (void)loadView {
    DuoRootView *root = [DuoRootView new];
    root.backgroundColor = [UIColor colorWithRed:0.055 green:0.047 blue:0.102 alpha:1];
    WKWebViewConfiguration *config = [WKWebViewConfiguration new];
    [config setURLSchemeHandler:[DuoPopBookImages new] forURLScheme:@"duopopbook"];
    [config setURLSchemeHandler:[DuoGameAssets new] forURLScheme:@"duoasset"];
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
    UIBarButtonItem *cards = [[UIBarButtonItem alloc] initWithImage:DuoToolbarImage(DuoToolbarCartridge, 9, cyan)
        style:UIBarButtonItemStylePlain target:self action:@selector(openToolbarCartridges)];
    cards.accessibilityLabel = @"卡带库";
    self.quotaItem = [[UIBarButtonItem alloc] initWithImage:DuoQuotaImage(-1)
        style:UIBarButtonItemStylePlain target:self action:@selector(openToolbarQuota)];
    self.quotaItem.accessibilityLabel = @"Codex 剩余额度";
    self.quotaItem.accessibilityValue = @"等待读取";
    self.dockQuota = -1;
    self.dockQuotaWindow = @"";
#if __has_include(<UIKit/UIHingeInteraction.h>)
    if (@available(iOS 27.1, *)) {
        sessions.axisBehavior = UIBarButtonItemAxisBehaviorVerticalPreferred;
        settings.axisBehavior = UIBarButtonItemAxisBehaviorVerticalPreferred;
        cards.axisBehavior = UIBarButtonItemAxisBehaviorVerticalPreferred;
        self.quotaItem.axisBehavior = UIBarButtonItemAxisBehaviorVerticalPreferred;
    }
#endif
    self.toolbarItems = @[sessions, settings, self.quotaItem, cards];
    NSURL *www = [[NSBundle mainBundle] URLForResource:@"www" withExtension:nil];
    NSURL *index = [www URLByAppendingPathComponent:@"index.html"];
    [self.web loadFileURL:index allowingReadAccessToURL:www];
    [self installHingeObserver];
}

- (BOOL)displaySupportsDock {
#if __has_include(<UIKit/UIHingeInteraction.h>)
    if (@available(iOS 27.1, *)) {
        if (self.hingeStatus == UIHingeStatusClosed) return YES;
        if (self.hingeStatus == UIHingeStatusFullyOpen && self.isViewLoaded) {
            CGSize size = self.view.bounds.size;
            return size.width > size.height;
        }
    }
#endif
    return NO;
}

- (BOOL)prefersStatusBarHidden { return !self.dockOnDisplay; }
- (UIStatusBarStyle)preferredStatusBarStyle { return UIStatusBarStyleLightContent; }
- (BOOL)prefersHomeIndicatorAutoHidden { return YES; }
- (BOOL)shouldAutorotate { return YES; }
- (UIInterfaceOrientationMask)supportedInterfaceOrientations { return UIInterfaceOrientationMaskAll; }

- (void)viewDidLayoutSubviews {
    [super viewDidLayoutSubviews];
    [self updateSystemToolbar];
    [self publishGeometry];
}

- (void)viewSafeAreaInsetsDidChange {
    [super viewSafeAreaInsetsDidChange];
    [self.view setNeedsLayout];
}

- (void)viewWillTransitionToSize:(CGSize)size withTransitionCoordinator:(id<UIViewControllerTransitionCoordinator>)coordinator {
    [super viewWillTransitionToSize:size withTransitionCoordinator:coordinator];
    if (self.pageReady && size.width > 0 && size.height > 0) {
        NSString *code = [NSString stringWithFormat:@"window.duoNative?.popViewport(%f,%f)", size.width, size.height];
        [self.web evaluateJavaScript:code completionHandler:nil];
    }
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
    [self.view layoutIfNeeded];
    self.lastPopHinge = nil;
    [self publishGeometryRestoring:YES];
    [self js:@"window.duoNative && duoNative.resume()"];
    // The first foreground layout can arrive before UIKit settles the display transition.
    __weak typeof(self) weakSelf = self;
    dispatch_after(dispatch_time(DISPATCH_TIME_NOW, 180 * NSEC_PER_MSEC), dispatch_get_main_queue(), ^{
        DuoViewController *controller = weakSelf;
        if (!controller || controller.view.window.windowScene.activationState != UISceneActivationStateForegroundActive) return;
        [controller publishGeometryRestoring:YES];
    });
}

- (void)appInactive {
    [self stopFeedback];
}

- (void)appBackground {
    [self.dualCamera stop];
    [self js:@"window.duoNative?.pauseGames()"];
}

- (void)updateGameCamera:(NSDictionary *)message {
    NSString *action = message[@"action"];
    if ([action isEqual:@"stop"]) { [self.dualCamera stop]; return; }
    NSString *title = [message[@"title"] isKindOfClass:NSString.class] ? message[@"title"] : @"";
    NSString *detail = [message[@"detail"] isKindOfClass:NSString.class] ? message[@"detail"] : @"";
    if (title.length > 96 || detail.length > 280) return;
    if ([action isEqual:@"content"]) {
        [self.dualCamera updateTitle:title detail:detail];
        [self.dualCamera updateCoverImage:[message[@"image"] isKindOfClass:NSString.class] ? message[@"image"] : @""];
        return;
    }
    if (![action isEqual:@"start"]) return;
    NSString *unavailable = @"unsupported";
#if __has_include(<UIKit/UIHingeInteraction.h>)
    if (@available(iOS 27.1, *)) {
        if (self.hingeAvailable && self.hingeStatus == UIHingeStatusFullyOpen &&
            self.view.window.windowScene.activationState == UISceneActivationStateForegroundActive) {
            if (!self.dualCamera) {
                __weak typeof(self) weakSelf = self;
                self.dualCamera = [[DuoDualCamera alloc] initWithOwner:self report:^(NSString *state) {
                    [weakSelf js:[NSString stringWithFormat:@"window.duoNative?.cameraStatus(%@)", JSString(state)]];
                }];
            }
            [self.dualCamera startWithTitle:title detail:detail];
            [self.dualCamera updateCoverImage:[message[@"image"] isKindOfClass:NSString.class] ? message[@"image"] : @""];
            return;
        }
        unavailable = @"unfold";
    }
#endif
    [self js:[NSString stringWithFormat:@"window.duoNative?.cameraStatus(%@)", JSString(unavailable)]];
}

- (void)openToolbarSessions { [self js:@"window.duoNative && duoNative.toolbarAction('slots')"]; }
- (void)openToolbarSettings { [self js:@"window.duoNative && duoNative.toolbarAction('settings')"]; }
- (void)openToolbarCartridges { [self js:@"window.duoNative && duoNative.toolbarAction('cartridges')"]; }
- (void)openToolbarQuota { [self js:@"window.duoNative && duoNative.toolbarAction('quota')"]; }

- (void)updateSystemToolbar {
    UINavigationController *nav = self.navigationController;
    BOOL dock = [self displaySupportsDock];
    if (self.dockOnDisplay != dock) {
        self.dockOnDisplay = dock;
        [((UIViewController *)nav ?: self) setNeedsStatusBarAppearanceUpdate];
    }
    BOOL show = self.toolbarEnabled && dock && !self.popViewerOpen;
    if (nav && nav.toolbarHidden == show) [nav setToolbarHidden:!show animated:NO];
}

- (void)updateToolbarQuota:(NSDictionary *)message {
    id value = message[@"percent"];
    NSInteger percent = [value isKindOfClass:NSNumber.class] ? MIN(100, MAX(0, [value integerValue])) : -1;
    id source = message[@"window"];
    NSString *window = [source isKindOfClass:NSString.class] ? source : @"";
    if (self.dockQuota == percent && [self.dockQuotaWindow isEqualToString:window]) return;
    self.dockQuota = percent;
    self.dockQuotaWindow = window;
    self.quotaItem.image = DuoQuotaImage(percent);
    self.quotaItem.accessibilityValue = percent < 0 ? @"等待读取" : [NSString stringWithFormat:@"%@ %ld%%", window, (long)percent];
}

#pragma mark - Bridge

- (void)userContentController:(WKUserContentController *)ucc didReceiveScriptMessage:(WKScriptMessage *)message {
    if (!message.frameInfo.isMainFrame) return;
    if (![message.body isKindOfClass:[NSDictionary class]]) return;
    NSDictionary *m = message.body;
    NSString *cmd = m[@"cmd"];
    if ([cmd isEqualToString:@"ready"]) {
        [self.dualCamera stop];
        self.pageReady = YES;
        self.popViewerOpen = NO;
        self.toolbarEnabled = [m[@"toolbar"] boolValue];
        [self updateSystemToolbar];
        [self setFeedbackEnabled:[m[@"sound"] boolValue]];
        self.lastGeometry = nil;
        self.lastPopHinge = nil;
        [self publishGeometry];
        [self publishPopHinge];
    } else if ([cmd isEqualToString:@"toolbar"]) {
        self.toolbarEnabled = [m[@"enabled"] boolValue];
        [self updateSystemToolbar];
    } else if ([cmd isEqualToString:@"popViewer"]) {
        self.popViewerOpen = [m[@"open"] boolValue];
        [self updateSystemToolbar];
    } else if ([cmd isEqualToString:@"popPageSound"] && [m[@"level"] isKindOfClass:NSNumber.class]) {
        [self setPageRustle:[m[@"level"] doubleValue]];
    } else if ([cmd isEqualToString:@"toolbarQuota"] && message.frameInfo.isMainFrame && message.frameInfo.request.URL.isFileURL) {
        [self updateToolbarQuota:m];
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
        NSString *style = [m[@"style"] isKindOfClass:NSString.class] ? m[@"style"] : @"";
        if ([style isEqualToString:@"paperOpen"] || [style isEqualToString:@"paperClose"] ||
            [style isEqualToString:@"paperTap"]) [self playPaperSound:style];
        else [self playFeedback:[m[@"style"] isEqual:@"key"]];
    } else if ([cmd isEqualToString:@"speak"] && [m[@"text"] isKindOfClass:NSString.class]) {
        [self speakReply:m[@"text"]];
    } else if (message.frameInfo.isMainFrame && message.frameInfo.request.URL.isFileURL) {
        if ([cmd isEqualToString:@"gameCamera"]) {
            [self updateGameCamera:m];
        } else if ([cmd isEqualToString:@"copyInput"] && [m[@"text"] isKindOfClass:NSString.class]) {
            UIPasteboard.generalPasteboard.string = m[@"text"];
        } else if ([cmd isEqualToString:@"pasteInput"] && [m[@"id"] isKindOfClass:NSNumber.class] && [m[@"limit"] isKindOfClass:NSNumber.class]) {
            [self pasteInput:m[@"id"] imageLimit:MAX(0, MIN(4, [m[@"limit"] integerValue]))];
        } else if ([cmd isEqualToString:@"pickPhotos"] && [m[@"id"] isKindOfClass:NSNumber.class] && [m[@"limit"] isKindOfClass:NSNumber.class]) {
            [self pickPhotos:m[@"id"] limit:MAX(1, MIN(4, [m[@"limit"] integerValue]))];
        } else if ([cmd isEqualToString:@"audioInputs"]) {
            [self publishAudioInputsSelecting:nil];
        } else if ([cmd isEqualToString:@"audioInputSelect"] && [m[@"uid"] isKindOfClass:NSString.class]) {
            [self publishAudioInputsSelecting:m[@"uid"]];
        } else if ([cmd isEqualToString:@"popWatch"]) {
            self.popWatching = [m[@"enabled"] isEqual:@YES];
            if (!self.popWatching) [self setPaperMotionEnabled:NO];
            [self publishPopHinge];
        } else if ([cmd isEqualToString:@"popMotion"]) {
            [self setPaperMotionEnabled:[m[@"enabled"] isEqual:@YES] && self.popWatching];
        } else if ([cmd isEqualToString:@"popLoadModel"] && DuoPopBookID(m[@"id"])) {
            NSString *job = m[@"id"];
            dispatch_async(dispatch_get_global_queue(QOS_CLASS_UTILITY, 0), ^{
                NSURL *file = [[DuoPopBookStore() URLByAppendingPathComponent:job isDirectory:YES] URLByAppendingPathComponent:@"scene.glb"];
                NSData *data = [NSData dataWithContentsOfURL:file];
                NSString *model = data.length <= 12 * 1024 * 1024 ? [data base64EncodedStringWithOptions:0] : nil;
                [self js:[NSString stringWithFormat:@"duoNative.popModel(%@)", JSString(@{@"id":job,@"data":model ?: @""})]];
            });
        } else if ([cmd isEqualToString:@"popSave"] && DuoPopBookID(m[@"id"]) &&
                   [m[@"atlas"] isKindOfClass:NSString.class] && [m[@"cover"] isKindOfClass:NSString.class]) {
            NSString *model = [m[@"model"] isKindOfClass:NSString.class] ? m[@"model"] : nil;
            [self savePopBook:m[@"id"] atlas:m[@"atlas"] cover:m[@"cover"] model:model];
        } else if ([cmd isEqualToString:@"popDelete"] && DuoPopBookID(m[@"id"])) {
            NSString *job = m[@"id"];
            dispatch_async(dispatch_get_global_queue(QOS_CLASS_UTILITY, 0), ^{
                NSURL *folder = [DuoPopBookStore() URLByAppendingPathComponent:job isDirectory:YES];
                NSFileManager *files = NSFileManager.defaultManager;
                BOOL ok = ![files fileExistsAtPath:folder.path] || [files removeItemAtURL:folder error:nil];
                [self js:[NSString stringWithFormat:@"duoNative.popDeleted(%@)", JSString(@{@"id":job,@"ok":@(ok)})]];
            });
        } else if ([cmd isEqualToString:@"gameAssetSave"] && [m[@"reqId"] isKindOfClass:NSNumber.class] &&
                   DuoAssetGameID(m[@"game"]) && DuoAssetSafeRelPath(m[@"path"]) &&
                   [m[@"b64"] isKindOfClass:NSString.class]) {
            [self saveGameAsset:m[@"reqId"] game:m[@"game"] relPath:m[@"path"] b64:m[@"b64"]];
        } else if ([cmd isEqualToString:@"gameAssetDelete"] && [m[@"reqId"] isKindOfClass:NSNumber.class] &&
                   DuoAssetGameID(m[@"game"]) && DuoAssetSafeRelPath(m[@"path"])) {
            NSNumber *reqId = m[@"reqId"];
            NSString *game = m[@"game"];
            NSString *relPath = m[@"path"];
            dispatch_async(dispatch_get_global_queue(QOS_CLASS_UTILITY, 0), ^{
                NSURL *root = DuoGameAssetStore(game);
                NSURL *target = [[root URLByAppendingPathComponent:relPath isDirectory:NO] URLByStandardizingPath];
                NSString *prefix = [root.path hasSuffix:@"/"] ? root.path : [root.path stringByAppendingString:@"/"];
                BOOL ok = NO;
                if ([target.path hasPrefix:prefix]) {
                    NSFileManager *fm = NSFileManager.defaultManager;
                    ok = ![fm fileExistsAtPath:target.path] || [fm removeItemAtURL:target error:nil];
                }
                [self js:[NSString stringWithFormat:@"window.duoNative && duoNative.gameAssetSaved(%@)",
                          JSString(@{@"reqId": reqId, @"ok": @(ok)})]];
            });
        } else if ([cmd isEqualToString:@"widgetSnapshot"]) [self publishWidget:m[@"data"] file:@"session.json"];
        else if ([cmd isEqualToString:@"widgetAccess"]) [self publishWidget:m[@"data"] file:@"access.json"];
    }
}

- (void)pickPhotos:(NSNumber *)request limit:(NSInteger)limit {
    if (self.photoRequest || self.presentedViewController) {
        [self js:[NSString stringWithFormat:@"duoNative.photos(%@)", JSString(@{@"id":request,@"images":@[],@"failed":@1})]];
        return;
    }
    PHPickerConfiguration *config = [PHPickerConfiguration new];
    config.filter = PHPickerFilter.imagesFilter;
    config.selectionLimit = limit;
    config.selection = PHPickerConfigurationSelectionOrdered;
    config.preferredAssetRepresentationMode = PHPickerConfigurationAssetRepresentationModeCurrent;
    PHPickerViewController *picker = [[PHPickerViewController alloc] initWithConfiguration:config];
    picker.modalPresentationStyle = UIModalPresentationFullScreen;
    picker.delegate = self;
    self.photoRequest = request;
    [self presentViewController:picker animated:YES completion:nil];
}

- (void)picker:(PHPickerViewController *)picker didFinishPicking:(NSArray<PHPickerResult *> *)results {
    NSNumber *request = self.photoRequest;
    [picker dismissViewControllerAnimated:YES completion:nil];
    if (!request) return;
    NSMutableArray *images = [NSMutableArray arrayWithCapacity:results.count];
    for (NSUInteger i = 0; i < results.count; i++) [images addObject:NSNull.null];
    dispatch_group_t loads = dispatch_group_create();
    [results enumerateObjectsUsingBlock:^(PHPickerResult *result, NSUInteger index, BOOL *stop) {
        if (![result.itemProvider canLoadObjectOfClass:UIImage.class]) return;
        dispatch_group_enter(loads);
        [result.itemProvider loadObjectOfClass:UIImage.class completionHandler:^(id<NSItemProviderReading> object, NSError *error) {
            NSString *image = DuoPhotoJPEG((UIImage *)object);
            dispatch_async(dispatch_get_main_queue(), ^{
                if (image) images[index] = image;
                dispatch_group_leave(loads);
            });
        }];
    }];
    dispatch_group_notify(loads, dispatch_get_main_queue(), ^{
        self.photoRequest = nil;
        [images removeObject:NSNull.null];
        [self js:[NSString stringWithFormat:@"duoNative.photos(%@)", JSString(@{
            @"id":request, @"images":images, @"failed":@(results.count-images.count)
        })]];
    });
}

- (void)savePopBook:(NSString *)job atlas:(NSString *)atlas cover:(NSString *)cover model:(NSString *)model {
    dispatch_async(dispatch_get_global_queue(QOS_CLASS_UTILITY, 0), ^{
        BOOL saved = NO;
        if (atlas.length <= 11184812 && cover.length <= 2097152 && model.length <= 16777216) {
            NSData *atlasData = atlas.length ? [[NSData alloc] initWithBase64EncodedString:atlas options:0] : nil;
            NSData *coverData = [[NSData alloc] initWithBase64EncodedString:cover options:0];
            NSData *modelData = model.length ? [[NSData alloc] initWithBase64EncodedString:model options:0] : nil;
            BOOL modelOK = !model.length || (modelData.length >= 20 && memcmp(modelData.bytes,"glTF",4) == 0);
            BOOL atlasOK = atlas.length ? atlasData.length >= 30 && memcmp(atlasData.bytes, "RIFF", 4) == 0 &&
                memcmp((const char *)atlasData.bytes + 8, "WEBP", 4) == 0 : modelData != nil;
            if (modelOK && atlasOK && coverData.length >= 4 &&
                ((const uint8_t *)coverData.bytes)[0] == 0xff && ((const uint8_t *)coverData.bytes)[1] == 0xd8) {
                NSFileManager *files = NSFileManager.defaultManager;
                NSURL *store = DuoPopBookStore();
                NSURL *folder = [store URLByAppendingPathComponent:job isDirectory:YES];
                NSURL *pending = [store URLByAppendingPathComponent:NSUUID.UUID.UUIDString isDirectory:YES];
                if ([files createDirectoryAtURL:pending withIntermediateDirectories:YES attributes:nil error:nil]) {
                    [pending setResourceValue:@YES forKey:NSURLIsExcludedFromBackupKey error:nil];
                    if ((!atlasData || [atlasData writeToURL:[pending URLByAppendingPathComponent:@"atlas.webp"] options:NSDataWritingAtomic error:nil]) &&
                        [coverData writeToURL:[pending URLByAppendingPathComponent:@"cover.jpg"] options:NSDataWritingAtomic error:nil] &&
                        (!modelData || [modelData writeToURL:[pending URLByAppendingPathComponent:@"scene.glb"] options:NSDataWritingAtomic error:nil])) {
                        if (![files fileExistsAtPath:folder.path]) {
                            saved = [files moveItemAtURL:pending toURL:folder error:nil];
                        } else if (modelData) {
                            saved = [files replaceItemAtURL:folder withItemAtURL:pending backupItemName:nil
                                                    options:NSFileManagerItemReplacementUsingNewMetadataOnly
                                           resultingItemURL:nil error:nil];
                        } else {
                            saved = [files fileExistsAtPath:[folder URLByAppendingPathComponent:@"atlas.webp"].path] &&
                                    [files fileExistsAtPath:[folder URLByAppendingPathComponent:@"cover.jpg"].path];
                        }
                    }
                    [files removeItemAtURL:pending error:nil];
                }
            }
        }
        [self js:[NSString stringWithFormat:@"duoNative.popSaved(%@)", JSString(@{@"id": job, @"ok": @(saved)})]];
    });
}

- (void)saveGameAsset:(NSNumber *)reqId game:(NSString *)game relPath:(NSString *)relPath b64:(NSString *)b64 {
    dispatch_async(dispatch_get_global_queue(QOS_CLASS_UTILITY, 0), ^{
        BOOL saved = NO;
        if (b64.length > 0 && b64.length <= 20971520) {
            NSData *data = [[NSData alloc] initWithBase64EncodedString:b64 options:0];
            if (DuoAssetValidateData(data, relPath.pathExtension)) {
                NSURL *root = DuoGameAssetStore(game);
                NSURL *target = [[root URLByAppendingPathComponent:relPath isDirectory:NO] URLByStandardizingPath];
                NSString *prefix = [root.path hasSuffix:@"/"] ? root.path : [root.path stringByAppendingString:@"/"];
                if ([target.path hasPrefix:prefix]) {
                    NSFileManager *fm = NSFileManager.defaultManager;
                    NSURL *parent = [target URLByDeletingLastPathComponent];
                    if ([fm createDirectoryAtURL:parent withIntermediateDirectories:YES attributes:nil error:nil]) {
                        [root setResourceValue:@YES forKey:NSURLIsExcludedFromBackupKey error:nil];
                        saved = [data writeToURL:target options:NSDataWritingAtomic error:nil];
                    }
                }
            }
        }
        [self js:[NSString stringWithFormat:@"window.duoNative && duoNative.gameAssetSaved(%@)",
                  JSString(@{@"reqId": reqId, @"ok": @(saved)})]];
    });
}

- (void)setPaperMotionEnabled:(BOOL)enabled {
    if (!enabled) { [self.paperMotion stopDeviceMotionUpdates]; return; }
    if (!self.paperMotion) self.paperMotion = [CMMotionManager new];
    if (!self.paperMotion.deviceMotionAvailable || self.paperMotion.deviceMotionActive) return;
    self.paperMotion.deviceMotionUpdateInterval = 1.0 / 30.0;
    __weak DuoViewController *weakSelf = self;
    [self.paperMotion startDeviceMotionUpdatesToQueue:NSOperationQueue.mainQueue withHandler:^(CMDeviceMotion *motion, NSError *error) {
        DuoViewController *controller = weakSelf;
        UIWindowScene *scene = controller.view.window.windowScene;
        if (!motion || !scene || scene.activationState != UISceneActivationStateForegroundActive) return;
        UIInterfaceOrientation orientation;
        if (@available(iOS 26.0, *)) orientation = scene.effectiveGeometry.interfaceOrientation;
        else orientation = scene.interfaceOrientation;
        // Core Motion axes stay in portrait coordinates. Rotate them into scene coordinates (right/up).
        double x = motion.gravity.x, y = motion.gravity.y;
        switch (orientation) {
            case UIInterfaceOrientationLandscapeLeft: x = motion.gravity.y; y = -motion.gravity.x; break;
            case UIInterfaceOrientationLandscapeRight: x = -motion.gravity.y; y = motion.gravity.x; break;
            case UIInterfaceOrientationPortraitUpsideDown: x = -x; y = -y; break;
            case UIInterfaceOrientationPortrait: break;
            default: return;
        }
        [controller js:[NSString stringWithFormat:@"duoNative.popMotion(%.4f,%.4f,%ld)", x, y, (long)orientation]];
    }];
}

- (void)pasteInput:(NSNumber *)requestID imageLimit:(NSInteger)limit {
    UIPasteboard *pasteboard = UIPasteboard.generalPasteboard;
    BOOL hasImages = pasteboard.hasImages;
    NSString *text = pasteboard.hasStrings ? pasteboard.string : nil;
    NSArray<UIImage *> *images = hasImages && limit ? pasteboard.images : nil;
    NSArray<UIImage *> *selected = [images subarrayWithRange:NSMakeRange(0, MIN(images.count, (NSUInteger)limit))];
    dispatch_async(dispatch_get_global_queue(QOS_CLASS_USER_INITIATED, 0), ^{
        NSMutableArray<NSString *> *encoded = [NSMutableArray array];
        for (UIImage *image in selected) {
            NSString *jpeg = DuoPhotoJPEG(image);
            if (jpeg) [encoded addObject:jpeg];
        }
        NSString *snippet = [NSString stringWithFormat:@"window.duoNative && duoNative.paste(%@)", JSString(@{
            @"id": requestID, @"text": text ?: @"", @"images": encoded, @"hasImages": @(hasImages)
        })];
        dispatch_async(dispatch_get_main_queue(), ^{ [self js:snippet]; });
    });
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
    [self.paperSound stop];
    [self.paperPageTimer invalidate];
    self.paperPageTimer = nil;
    [self.paperPageLoop stop];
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

static AVAudioPlayer *DuoPaperClip(NSString *style) {
    const BOOL tap = [style isEqualToString:@"paperTap"];
    const BOOL close = [style isEqualToString:@"paperClose"];
    const BOOL page = [style isEqualToString:@"paperPage"];
    const uint32_t rate = 22050;
    const double duration = tap ? .105 : close ? .235 : page ? 1.32 : .275;
    const uint32_t count = (uint32_t)(rate * duration), bytes = count * sizeof(int16_t);
    NSMutableData *wav = DuoWaveHeader(rate, bytes);
    const NSUInteger offset = wav.length;
    [wav increaseLengthBy:bytes];
    int16_t *samples = (int16_t *)((uint8_t *)wav.mutableBytes + offset);
    uint32_t noise = tap ? 173 : close ? 977 : page ? 1733 : 2489;
    double air = 0, body = 0, grain = 0;
    for (uint32_t i = 0; i < count; i++) {
        noise ^= noise << 13;
        noise ^= noise >> 17;
        noise ^= noise << 5;
        const double white = (double)noise / UINT32_MAX * 2 - 1;
        const double t = (double)i / rate, p = (double)i / count;
        air += (white - air) * .49;
        body += (air - body) * .13;
        grain += (fabs(white) - grain) * .022;
        const double edge = MIN(1.0, t / .004) * MIN(1.0, (duration - t) / (page ? .004 : .030));
        const double swipe = page ? .8 + .12 * cos(8 * M_PI * p) + .08 * sin(22 * M_PI * p) :
            tap ? exp(-5.8 * p) : sin(M_PI * p) * (close ? .55 + .75 * p : .98 - .28 * p);
        const double snap = close ? exp(-pow((p - .78) / .077, 2)) * .26 : 0;
        const double texture = (air - body) * (tap ? .92 : .68) + body * (tap ? .23 : .55) +
            (white - air) * (.10 + .65 * MAX(0, grain - .42));
        samples[i] = (int16_t)((tap ? 11400 : 8600) * edge * (swipe + snap) * texture);
    }
    AVAudioPlayer *player = [[AVAudioPlayer alloc] initWithData:wav error:nil];
    [player prepareToPlay];
    return player;
}

- (void)fadePageRustle {
    [self.paperPageTimer invalidate];
    self.paperPageTimer = nil;
    if (!self.paperPageLoop.isPlaying) return;
    [self.paperPageLoop setVolume:0 fadeDuration:.10];
    __weak DuoViewController *weakSelf = self;
    self.paperPageTimer = [NSTimer scheduledTimerWithTimeInterval:.12 repeats:NO block:^(NSTimer *timer) {
        [weakSelf.paperPageLoop stop];
        weakSelf.paperPageTimer = nil;
    }];
}

- (void)setPageRustle:(double)level {
    if (!isfinite(level) || level <= 0) { [self fadePageRustle]; return; }
    if (!self.popViewerOpen || !self.soundEnabled || self.recorder || self.replyPlayer.isPlaying || self.voice.isSpeaking ||
        self.view.window.windowScene.activationState != UISceneActivationStateForegroundActive) return;
    if (!self.paperPageLoop) {
        self.paperPageLoop = DuoPaperClip(@"paperPage");
        self.paperPageLoop.numberOfLoops = -1;
    }
    if (!self.paperPageLoop.isPlaying) {
        self.paperPageLoop.currentTime = 0;
        self.paperPageLoop.volume = 0;
        [self.paperPageLoop play];
    }
    [self.paperPageLoop setVolume:(float)MIN(level, 1) fadeDuration:.045];
    [self.paperPageTimer invalidate];
    __weak DuoViewController *weakSelf = self;
    self.paperPageTimer = [NSTimer scheduledTimerWithTimeInterval:.16 repeats:NO block:^(NSTimer *timer) {
        [weakSelf fadePageRustle];
    }];
}

- (void)playPaperSound:(NSString *)style {
    if (!self.soundEnabled || self.recorder || self.replyPlayer.isPlaying || self.voice.isSpeaking ||
        self.view.window.windowScene.activationState != UISceneActivationStateForegroundActive) return;
    if (!self.paperClips) self.paperClips = [NSMutableDictionary dictionary];
    AVAudioPlayer *player = self.paperClips[style];
    if (!player) {
        player = DuoPaperClip(style);
        if (!player) return;
        self.paperClips[style] = player;
    }
    if (self.paperSound != player) [self.paperSound stop];
    self.paperSound = player;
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
    if ((action.sourceFrame && !action.sourceFrame.isMainFrame) || (action.targetFrame && !action.targetFrame.isMainFrame)) {
        BOOL localFrame = action.targetFrame && !action.targetFrame.isMainFrame &&
            ([url.absoluteString isEqualToString:@"about:srcdoc"] || [url.absoluteString isEqualToString:@"about:blank"]);
        decisionHandler(localFrame ? WKNavigationActionPolicyAllow : WKNavigationActionPolicyCancel);
        return;
    }
    if (url.isFileURL || [url.scheme isEqualToString:@"about"]) { decisionHandler(WKNavigationActionPolicyAllow); return; }
    [[UIApplication sharedApplication] openURL:url options:@{} completionHandler:nil];
    decisionHandler(WKNavigationActionPolicyCancel);
}

- (WKWebView *)webView:(WKWebView *)webView createWebViewWithConfiguration:(WKWebViewConfiguration *)c
   forNavigationAction:(WKNavigationAction *)action windowFeatures:(WKWindowFeatures *)f {
    if (action.sourceFrame.isMainFrame && action.request.URL) [[UIApplication sharedApplication] openURL:action.request.URL options:@{} completionHandler:nil];
    return nil;
}

#pragma mark - Voice capture (16 kHz mono PCM, only when the Y key is held)

- (NSArray<AVAudioSessionPortDescription *> *)availableAudioInputs {
    AVAudioSession *session = AVAudioSession.sharedInstance;
    if (self.recorder) return session.availableInputs ?: @[];

    NSString *category = session.category;
    NSString *mode = session.mode;
    AVAudioSessionRouteSharingPolicy policy = session.routeSharingPolicy;
    AVAudioSessionCategoryOptions options = session.categoryOptions;
    // Read input ports without activating a recording session or taking audio focus.
    if (![session setCategory:AVAudioSessionCategoryPlayAndRecord
                         mode:AVAudioSessionModeDefault
                      options:DuoRecordingOptions | AVAudioSessionCategoryOptionMixWithOthers error:nil]) return nil;
    NSArray *inputs = session.availableInputs ?: @[];
    [session setCategory:category mode:mode routeSharingPolicy:policy options:options error:nil];
    return inputs;
}

- (void)publishAudioInputsSelecting:(NSString *)uid {
    NSArray<AVAudioSessionPortDescription *> *inputs = [self availableAudioInputs];
    NSUserDefaults *defaults = NSUserDefaults.standardUserDefaults;
    NSString *error = inputs ? @"" : @"暂时无法读取麦克风列表";
    if (uid && uid.length == 0) {
        [defaults removeObjectForKey:DuoAudioInputKey];
    } else if (uid) {
        AVAudioSessionPortDescription *port = DuoFindAudioInput(inputs, uid);
        if (port) {
            [defaults setObject:@{@"uid": port.UID, @"name": DuoAudioInputName(port)} forKey:DuoAudioInputKey];
        } else if (inputs) {
            error = @"该麦克风已断开，请重新选择";
        }
    }
    NSMutableArray *devices = [NSMutableArray arrayWithCapacity:inputs.count];
    for (AVAudioSessionPortDescription *port in inputs) {
        BOOL bluetooth = [port.portType isEqualToString:AVAudioSessionPortBluetoothHFP] ||
                         [port.portType isEqualToString:AVAudioSessionPortBluetoothLE];
        [devices addObject:@{@"uid": port.UID, @"name": DuoAudioInputName(port), @"bluetooth": @(bluetooth)}];
    }
    NSDictionary *preferred = [defaults dictionaryForKey:DuoAudioInputKey] ?: @{};
    [self js:[NSString stringWithFormat:@"duoNative.audioInputs(%@)",
              JSString(@{@"devices": devices, @"preferred": preferred, @"error": error})]];
}

- (void)finishRecordingSession {
    [AVAudioSession.sharedInstance setActive:NO withOptions:AVAudioSessionSetActiveOptionNotifyOthersOnDeactivation error:nil];
    [self setAmbientAudio];
}

- (void)startRecording {
    if (self.recorder) return;
    NSUInteger generation = ++self.recordingGeneration;
    [self stopFeedback];
    AVAudioSession *session = [AVAudioSession sharedInstance];
    [session requestRecordPermission:^(BOOL granted) {
        dispatch_async(dispatch_get_main_queue(), ^{
            if (generation != self.recordingGeneration) return;
            if (!granted) { [self js:@"duoNative.rec({error:'没有麦克风权限，可在 设置 > 贾维斯 中打开'})"]; return; }
            if (![session setCategory:AVAudioSessionCategoryPlayAndRecord mode:AVAudioSessionModeDefault
                             options:DuoRecordingOptions error:nil] || ![session setActive:YES error:nil]) {
                [self setAmbientAudio];
                [self js:@"duoNative.rec({error:'无法启用麦克风，请稍后重试'})"];
                return;
            }
            NSString *uid = [NSUserDefaults.standardUserDefaults dictionaryForKey:DuoAudioInputKey][@"uid"];
            AVAudioSessionPortDescription *preferred = DuoFindAudioInput(session.availableInputs, uid);
            if (![session setPreferredInput:preferred error:nil] && preferred) {
                [session setPreferredInput:nil error:nil];
            }
            self.recordURL = [NSURL fileURLWithPath:[NSTemporaryDirectory() stringByAppendingPathComponent:@"duo-voice.wav"]];
            NSDictionary *settings = @{
                AVFormatIDKey: @(kAudioFormatLinearPCM), AVSampleRateKey: @16000.0, AVNumberOfChannelsKey: @1,
                AVLinearPCMBitDepthKey: @16, AVLinearPCMIsFloatKey: @NO, AVLinearPCMIsBigEndianKey: @NO,
            };
            self.recorder = [[AVAudioRecorder alloc] initWithURL:self.recordURL settings:settings error:nil];
            self.recorder.meteringEnabled = YES;
            if (![self.recorder recordForDuration:45]) {
                self.recorder = nil;
                [[NSFileManager defaultManager] removeItemAtURL:self.recordURL error:nil];
                [self finishRecordingSession];
                [self js:@"duoNative.rec({error:'无法开始录音'})"];
                return;
            }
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
    self.recordingGeneration++;
    [self.meterTimer invalidate];
    self.meterTimer = nil;
    if (!self.recorder) { [self js:@"duoNative.rec({error:'没有录到声音'})"]; return; }
    [self.recorder stop];
    self.recorder = nil;
    NSData *wav = [NSData dataWithContentsOfURL:self.recordURL];
    [[NSFileManager defaultManager] removeItemAtURL:self.recordURL error:nil];
    NSData *pcm = [self pcmFromWav:wav];
    if (pcm.length < 3200) {
        [self js:@"duoNative.rec({error:'说话时间太短'})"];
    } else {
        NSString *b64 = [pcm base64EncodedStringWithOptions:0];
        [self js:[NSString stringWithFormat:@"duoNative.rec(%@)", JSString(@{@"b64": b64})]];
    }
    dispatch_async(dispatch_get_main_queue(), ^{
        if (self.recorder) return;
        [self finishRecordingSession];
    });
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
                UIHinge *hinge = update.hinge;
                BOOL changed = controller.hingeAvailable != (hinge != nil) || controller.hingeStatus != hinge.status;
                controller.hingeAvailable = hinge != nil;
                controller.hingeStatus = hinge.status;
                controller.hingeAngle = hinge.angle;
                if (changed && (!hinge || hinge.status != UIHingeStatusFullyOpen)) [controller.dualCamera stop];
                [controller publishPopHinge];
                if (!changed) return;
                [controller updateSystemToolbar];
                [controller.view setNeedsUpdateConstraints];
                [controller.view setNeedsLayout];
            }]];
    }
#endif
}

- (void)publishPopHinge {
    if (!self.pageReady) return;
    NSString *posture = @"unknown";
    id ratio = NSNull.null;
#if __has_include(<UIKit/UIHingeInteraction.h>)
    if (@available(iOS 27.1, *)) {
        if (self.hingeAvailable) {
            switch (self.hingeStatus) {
                case UIHingeStatusClosed: posture = @"closed"; ratio = @0; break;
                case UIHingeStatusFullyOpen: posture = @"flat"; ratio = @1; break;
                case UIHingeStatusPartiallyOpen:
                    posture = @"half";
                    if (self.popWatching && isfinite(self.hingeAngle)) {
                        ratio = @(MIN(1.0, round(200.0 * fabs(self.hingeAngle) / M_PI) / 200.0));
                    }
                    break;
            }
        }
    }
#endif
    NSDictionary *state = @{
        @"posture": posture, @"ratio": ratio, @"attached": @(self.hingeAvailable)
    };
    if ([state isEqualToDictionary:self.lastPopHinge]) return;
    self.lastPopHinge = state;
    [self.web evaluateJavaScript:[NSString stringWithFormat:@"window.duoNative?.popHinge(%@)", JSString(state)]
                completionHandler:nil];
}

- (void)publishGeometry {
    [self publishGeometryRestoring:NO];
}

- (void)publishGeometryRestoring:(BOOL)restoring {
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
        if (self.hingeStatus != UIHingeStatusClosed || restoring) {
            for (UIViewReservedRegion *region in [self.view reservedRegionsOfKind:UIViewReservedRegionKind.divisionRegionKind
                    options:UIViewReservedRegionQueryOptionsIncludeInactive]) {
                if (self.hingeStatus == UIHingeStatusClosed && region.isActive) continue;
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
    if (!restoring && [geometry isEqualToDictionary:self.lastGeometry]) return;
    self.lastGeometry = geometry;
    [self.web evaluateJavaScript:[NSString stringWithFormat:@"window.duoNative?.geometry(%@,%@)",
                                  JSString(geometry), restoring ? @"true" : @"false"]
                completionHandler:nil];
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
- (void)sceneDidBecomeActive:(UIScene *)scene {
    UIApplication.sharedApplication.idleTimerDisabled = YES;
    DuoNavigationController *nav = (DuoNavigationController *)self.window.rootViewController;
    [(DuoViewController *)nav.topViewController appActive];
}
- (void)sceneWillResignActive:(UIScene *)scene {
    UIApplication.sharedApplication.idleTimerDisabled = NO;
    DuoNavigationController *nav = (DuoNavigationController *)self.window.rootViewController;
    [(DuoViewController *)nav.topViewController appInactive];
}
- (void)sceneDidEnterBackground:(UIScene *)scene {
    DuoNavigationController *nav = (DuoNavigationController *)self.window.rootViewController;
    [(DuoViewController *)nav.topViewController appBackground];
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
