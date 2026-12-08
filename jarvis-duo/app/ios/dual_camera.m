#import "dual_camera.h"
#import <AVFoundation/AVFoundation.h>
#import <ImageIO/ImageIO.h>

@interface DuoCameraPreview : UIView
@end

@implementation DuoCameraPreview
+ (Class)layerClass { return AVCaptureVideoPreviewLayer.class; }
- (void)layoutSubviews {
    [super layoutSubviews];
    AVCaptureConnection *connection = ((AVCaptureVideoPreviewLayer *)self.layer).connection;
    if (@available(iOS 17.0, *)) {
        UIInterfaceOrientation orientation = self.window.windowScene.interfaceOrientation;
        CGFloat angle = orientation == UIInterfaceOrientationLandscapeRight ? 0 :
            orientation == UIInterfaceOrientationLandscapeLeft ? 180 :
            orientation == UIInterfaceOrientationPortraitUpsideDown ? 270 : 90;
        if ([connection isVideoRotationAngleSupported:angle]) connection.videoRotationAngle = angle;
    }
}
@end

@interface DuoCoverSceneDelegate : UIResponder <UIWindowSceneDelegate>
@property (nonatomic, strong) UIWindow *window;
@property (nonatomic, strong) UILabel *titleLabel;
@property (nonatomic, strong) UILabel *detailLabel;
@property (nonatomic, strong) UIImageView *board;
@end

@interface DuoDualCamera ()
@property (nonatomic, weak) UIViewController *owner;
@property (nonatomic, copy) void (^report)(NSString *);
@property (atomic) NSUInteger generation;
@property (nonatomic, strong) dispatch_queue_t queue;
@property (nonatomic, strong) AVCaptureSession *session;
@property (nonatomic, strong) DuoCameraPreview *preview;
@property (nonatomic, strong) UISceneAccessoryRegistration *registration API_AVAILABLE(ios(27.0));
@property (nonatomic, weak) DuoCoverSceneDelegate *cover;
@property (nonatomic, copy) NSString *ticket;
@property (nonatomic, copy) NSString *title;
@property (nonatomic, copy) NSString *detail;
@property (nonatomic, copy) NSString *lastImage;
@property (nonatomic, strong) UIImage *coverImage;
@property (nonatomic, strong) id captureFailureObserver;
- (void)coverConnected:(DuoCoverSceneDelegate *)cover;
- (void)coverDisconnected:(DuoCoverSceneDelegate *)cover;
@end

static __weak DuoDualCamera *DuoActiveCamera;

@implementation DuoCoverSceneDelegate
- (void)scene:(UIScene *)scene willConnectToSession:(UISceneSession *)session options:(UISceneConnectionOptions *)options {
    if (@available(iOS 27.1, *)) {
        DuoDualCamera *camera = DuoActiveCamera;
        if (!camera.ticket || ![options.sceneAccessoryUserInfo isEqual:camera.ticket] ||
            ![scene isKindOfClass:UIWindowScene.class]) return;
        UIViewController *controller = [UIViewController new];
        controller.view.backgroundColor = [UIColor colorWithRed:.07 green:.05 blue:.14 alpha:1];
        self.titleLabel = [UILabel new];
        self.titleLabel.font = [UIFont monospacedSystemFontOfSize:31 weight:UIFontWeightHeavy];
        self.titleLabel.textColor = [UIColor colorWithRed:.37 green:.95 blue:.88 alpha:1];
        self.detailLabel = [UILabel new];
        self.detailLabel.font = [UIFont systemFontOfSize:20 weight:UIFontWeightMedium];
        self.detailLabel.textColor = [UIColor colorWithRed:.93 green:.89 blue:.97 alpha:1];
        self.board = [UIImageView new];
        self.board.contentMode = UIViewContentModeScaleAspectFit;
        self.board.hidden = YES;
        self.board.isAccessibilityElement = YES;
        self.board.accessibilityLabel = @"画手正在画的图";
        [self.board setContentCompressionResistancePriority:UILayoutPriorityDefaultLow forAxis:UILayoutConstraintAxisVertical];
        for (UILabel *label in @[self.titleLabel, self.detailLabel]) {
            label.numberOfLines = 0;
            label.textAlignment = NSTextAlignmentCenter;
        }
        UIStackView *stack = [[UIStackView alloc] initWithArrangedSubviews:@[self.titleLabel,self.board,self.detailLabel]];
        stack.axis = UILayoutConstraintAxisVertical;
        stack.spacing = 14;
        stack.translatesAutoresizingMaskIntoConstraints = NO;
        [controller.view addSubview:stack];
        UILayoutGuide *safe = controller.view.safeAreaLayoutGuide;
        NSLayoutConstraint *imageHeight = [self.board.heightAnchor constraintEqualToAnchor:safe.heightAnchor multiplier:.65];
        imageHeight.priority = UILayoutPriorityDefaultHigh;
        [NSLayoutConstraint activateConstraints:@[
            imageHeight,
            [stack.centerYAnchor constraintEqualToAnchor:safe.centerYAnchor],
            [stack.topAnchor constraintGreaterThanOrEqualToAnchor:safe.topAnchor constant:6],
            [stack.bottomAnchor constraintLessThanOrEqualToAnchor:safe.bottomAnchor constant:-6],
            [stack.leadingAnchor constraintEqualToAnchor:safe.leadingAnchor constant:18],
            [stack.trailingAnchor constraintEqualToAnchor:safe.trailingAnchor constant:-18]
        ]];
        self.window = [[UIWindow alloc] initWithWindowScene:(UIWindowScene *)scene];
        self.window.rootViewController = controller;
        [self.window makeKeyAndVisible];
        [camera coverConnected:self];
    }
}
- (void)sceneDidDisconnect:(UIScene *)scene {
    [DuoActiveCamera coverDisconnected:self];
    self.window = nil;
}
@end

@implementation DuoDualCamera
- (instancetype)initWithOwner:(UIViewController *)owner report:(void (^)(NSString *))report {
    if ((self = [super init])) {
        _owner = owner;
        _report = [report copy];
        _queue = dispatch_queue_create("jarvis.duo.camera", DISPATCH_QUEUE_SERIAL);
    }
    return self;
}

- (void)startWithTitle:(NSString *)title detail:(NSString *)detail {
    [self updateTitle:title detail:detail];
    if (self.ticket) return;
    if (@available(iOS 27.1, *)) {
        self.ticket = NSUUID.UUID.UUIDString;
        NSUInteger attempt = ++self.generation;
        self.report(@"starting");
        AVAuthorizationStatus status = [AVCaptureDevice authorizationStatusForMediaType:AVMediaTypeVideo];
        if (status == AVAuthorizationStatusAuthorized) [self configure:attempt];
        else if (status == AVAuthorizationStatusNotDetermined) {
            [AVCaptureDevice requestAccessForMediaType:AVMediaTypeVideo completionHandler:^(BOOL granted) {
                dispatch_async(dispatch_get_main_queue(), ^{
                    if (self.generation != attempt) return;
                    if (granted) [self configure:attempt];
                    else [self finish:@"denied"];
                });
            }];
        } else [self finish:@"denied"];
    } else self.report(@"unsupported");
}

- (void)configure:(NSUInteger)attempt {
    dispatch_async(self.queue, ^{
        if (self.generation != attempt) return;
        AVCaptureDevice *device = [AVCaptureDevice defaultDeviceWithDeviceType:AVCaptureDeviceTypeBuiltInWideAngleCamera
            mediaType:AVMediaTypeVideo position:AVCaptureDevicePositionBack];
        AVCaptureDeviceInput *input = device ? [AVCaptureDeviceInput deviceInputWithDevice:device error:nil] : nil;
        AVCaptureSession *session = [AVCaptureSession new];
        if ([session canSetSessionPreset:AVCaptureSessionPresetMedium]) session.sessionPreset = AVCaptureSessionPresetMedium;
        if (input && [session canAddInput:input]) [session addInput:input];
        else session = nil;
        dispatch_async(dispatch_get_main_queue(), ^{
            if (self.generation != attempt) return;
            if (session) [self presentSession:session attempt:attempt];
            else [self finish:@"error"];
        });
    });
}

- (void)presentSession:(AVCaptureSession *)session attempt:(NSUInteger)attempt {
    if (@available(iOS 27.1, *)) {
        if (!self.owner.view.window || self.owner.view.window.windowScene.activationState == UISceneActivationStateBackground) {
            [self finish:@"stopped"];
            return;
        }
        self.session = session;
        DuoCameraPreview *preview = [DuoCameraPreview new];
        preview.translatesAutoresizingMaskIntoConstraints = NO;
        preview.clipsToBounds = YES;
        preview.userInteractionEnabled = NO;
        preview.accessibilityLabel = @"后置相机预览";
        preview.isAccessibilityElement = YES;
        preview.layer.borderWidth = 2;
        preview.layer.borderColor = [UIColor colorWithRed:.37 green:.95 blue:.88 alpha:1].CGColor;
        AVCaptureVideoPreviewLayer *layer = (AVCaptureVideoPreviewLayer *)preview.layer;
        layer.session = session;
        layer.videoGravity = AVLayerVideoGravityResizeAspectFill;
        [self.owner.view addSubview:preview];
        UILayoutGuide *safe = self.owner.view.safeAreaLayoutGuide;
        [NSLayoutConstraint activateConstraints:@[
            [preview.topAnchor constraintEqualToAnchor:safe.topAnchor constant:48],
            [preview.trailingAnchor constraintEqualToAnchor:safe.trailingAnchor constant:-12],
            [preview.widthAnchor constraintEqualToConstant:108],
            [preview.heightAnchor constraintEqualToConstant:76]
        ]];
        self.preview = preview;
        __weak typeof(self) weakSelf = self;
        self.captureFailureObserver = [NSNotificationCenter.defaultCenter addObserverForName:AVCaptureSessionRuntimeErrorNotification
            object:session queue:NSOperationQueue.mainQueue usingBlock:^(__unused NSNotification *notification) {
                DuoDualCamera *camera = weakSelf;
                if (camera.session == session) [camera finish:@"error"];
            }];
        UISceneConfiguration *configuration = [UISceneConfiguration new];
        configuration.delegateClass = DuoCoverSceneDelegate.class;
        DuoActiveCamera = self;
        UISceneAccessory *accessory = [UISceneAccessory cameraCaptureSceneAccessoryWithConfiguration:configuration userInfo:self.ticket];
        self.registration = [self.owner registerSceneAccessory:accessory];
        self.registration.enabled = YES;
        dispatch_async(self.queue, ^{
            if (self.generation != attempt) return;
            [session startRunning];
            BOOL running = session.isRunning;
            dispatch_async(dispatch_get_main_queue(), ^{
                if (self.generation != attempt) return;
                if (!running) [self finish:@"error"];
                else {
                    [self.preview setNeedsLayout];
                    self.report(self.cover ? @"dual" : @"camera");
                }
            });
        });
    }
}

- (void)updateTitle:(NSString *)title detail:(NSString *)detail {
    self.title = title.length ? title : @"贾维斯";
    self.detail = detail ?: @"";
    self.cover.titleLabel.text = self.title;
    self.cover.detailLabel.text = self.detail;
    self.cover.detailLabel.hidden = self.detail.length == 0;
}

- (void)updateCoverImage:(NSString *)encoded {
    if ([self.lastImage isEqualToString:encoded] || (!self.lastImage && !encoded.length)) return;
    self.lastImage = encoded ?: @"";
    UIImage *image = nil;
    if (encoded.length && encoded.length <= 90000) {
        NSData *data = [[NSData alloc] initWithBase64EncodedString:encoded options:0];
        CGImageSourceRef source = data ? CGImageSourceCreateWithData((__bridge CFDataRef)data, NULL) : NULL;
        if (source) {
            NSDictionary *props = CFBridgingRelease(CGImageSourceCopyPropertiesAtIndex(source, 0, NULL));
            NSUInteger width = [props[(id)kCGImagePropertyPixelWidth] unsignedIntegerValue];
            NSUInteger height = [props[(id)kCGImagePropertyPixelHeight] unsignedIntegerValue];
            CFStringRef type = CGImageSourceGetType(source);
            if (type && CFEqual(type, CFSTR("public.jpeg")) && width && height &&
                width <= 640 && height <= 640) image = [UIImage imageWithData:data];
            CFRelease(source);
        }
    }
    self.coverImage = image;
    self.cover.board.image = image;
    self.cover.board.hidden = !image;
}

- (void)coverConnected:(DuoCoverSceneDelegate *)cover {
    self.cover = cover;
    [self updateTitle:self.title detail:self.detail];
    cover.board.image = self.coverImage;
    cover.board.hidden = !self.coverImage;
    self.report(@"dual");
}

- (void)coverDisconnected:(DuoCoverSceneDelegate *)cover {
    if (self.cover != cover) return;
    self.cover = nil;
    if (self.ticket) self.report(@"camera");
}

- (void)stop {
    if (self.ticket) [self finish:@"stopped"];
}

- (void)finish:(NSString *)state {
    ++self.generation;
    self.ticket = nil;
    self.cover.window.hidden = YES;
    self.cover = nil;
    [self updateCoverImage:@""];
    if (DuoActiveCamera == self) DuoActiveCamera = nil;
    if (@available(iOS 27.0, *)) {
        if (self.registration) {
            self.registration.enabled = NO;
            [self.owner unregisterSceneAccessory:self.registration];
            self.registration = nil;
        }
    }
    if (self.captureFailureObserver) {
        [NSNotificationCenter.defaultCenter removeObserver:self.captureFailureObserver];
        self.captureFailureObserver = nil;
    }
    AVCaptureSession *session = self.session;
    self.session = nil;
    ((AVCaptureVideoPreviewLayer *)self.preview.layer).session = nil;
    [self.preview removeFromSuperview];
    self.preview = nil;
    if (session) dispatch_async(self.queue, ^{ [session stopRunning]; });
    self.report(state);
}
@end
