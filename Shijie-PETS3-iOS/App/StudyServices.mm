#import "StudyServices.h"
#import <UIKit/UIKit.h>
#import <CoreGraphics/CoreGraphics.h>
#include "GrammarEngine.hpp"
#include <cmath>
#include <algorithm>

static NSString *const sourceRoot=@"https://eol.nju.edu.cn/pets/";
static BOOL period(NSString *s) {
    if(![s isKindOfClass:NSString.class] || s.length!=6)return NO;
    static NSRegularExpression *re;
    static dispatch_once_t once;
    dispatch_once(&once,^{re=[NSRegularExpression regularExpressionWithPattern:@"^(201009|201[1-9](03|09))$" options:0 error:NULL];});
    return [re firstMatchInString:s options:0 range:NSMakeRange(0,s.length)]!=nil;
}
static BOOL number(id arg){return [arg isKindOfClass:NSNumber.class];}

@interface StudyServices () <NSURLSessionTaskDelegate>
@property(nonatomic,copy) SJReply reply;
@property(nonatomic,strong) NSURL *cache;
@property(nonatomic,strong) NSURLSession *session;
@property(nonatomic,strong) NSURLSessionDownloadTask *transfer;
@property(nonatomic,strong) NSOperationQueue *inference;
@property(nonatomic,strong) dispatch_queue_t pages;
@property(atomic) NSInteger pdfToken;
@property(atomic) NSInteger reviewToken;
@property(nonatomic,strong) NSNumber *activeReview;
@end

@implementation StudyServices
- (instancetype)initWithReply:(SJReply)reply {
    self=[super init];
    if(self){
        self.reply=reply;
        self.pages=dispatch_queue_create("cn.shijie.pets3.pdf", DISPATCH_QUEUE_SERIAL);
        self.inference=[NSOperationQueue new];
        self.inference.maxConcurrentOperationCount=1;
        self.inference.qualityOfService=NSQualityOfServiceUserInitiated;
        NSURL *parent=[NSFileManager.defaultManager URLsForDirectory:NSCachesDirectory inDomains:NSUserDomainMask].firstObject;
        self.cache=[parent URLByAppendingPathComponent:@"PastPapers" isDirectory:YES];
        [NSFileManager.defaultManager createDirectoryAtURL:self.cache withIntermediateDirectories:YES attributes:nil error:NULL];
        NSURLSessionConfiguration *configuration=NSURLSessionConfiguration.ephemeralSessionConfiguration;
        configuration.timeoutIntervalForRequest=25; configuration.timeoutIntervalForResource=90;
        configuration.URLCache=nil;
        self.session=[NSURLSession sessionWithConfiguration:configuration delegate:self delegateQueue:nil];
    }
    return self;
}
- (NSURL *)paper:(NSString *)code {
    return [self.cache URLByAppendingPathComponent:[code stringByAppendingString:@".pdf"]];
}
- (NSArray<NSString *> *)cacheList {
    NSMutableArray *codes=[NSMutableArray new];
    for(NSString *file in [NSFileManager.defaultManager contentsOfDirectoryAtPath:self.cache.path error:NULL]){
        NSString *code=file.stringByDeletingPathExtension;
        if([file.pathExtension isEqualToString:@"pdf"] && period(code))[codes addObject:code];
    }
    return codes;
}
- (void)URLSession:(NSURLSession *)session task:(NSURLSessionTask *)task willPerformHTTPRedirection:(NSHTTPURLResponse *)response newRequest:(NSURLRequest *)request completionHandler:(void (^)(NSURLRequest *))handler {
    handler(nil);
}
- (void)cancelPDF {self.pdfToken++;[self.transfer cancel];self.transfer=nil;}
- (void)sendPage:(NSNumber *)job token:(NSInteger)token index:(NSInteger)i count:(NSInteger)n image:(NSString *)image {
    dispatch_async(dispatch_get_main_queue(),^{
        if(self.pdfToken==token) self.reply(@"receivePaper",@[job,@(i),@(n),image?:@""]);
    });
}
- (void)render:(NSURL *)file token:(NSInteger)token job:(NSNumber *)job index:(NSInteger)requested {
    dispatch_async(self.pages,^{
        @autoreleasepool {
            if(token!=self.pdfToken)return;
            CGPDFDocumentRef doc=CGPDFDocumentCreateWithURL((__bridge CFURLRef)file);
            NSInteger count=doc?(NSInteger)CGPDFDocumentGetNumberOfPages(doc):0;
            NSInteger i=MAX(0,MIN(requested,count-1));
            CGPDFPageRef page=count?CGPDFDocumentGetPage(doc,i+1):NULL;
            NSString *image=nil;
            if(page) {
                CGRect bounds=CGPDFPageGetBoxRect(page,kCGPDFCropBox);
                if(CGPDFPageGetRotationAngle(page)%180!=0)std::swap(bounds.size.width,bounds.size.height);
                double w=bounds.size.width,h=bounds.size.height;
                if(w>0&&h>0&&std::isfinite(w)&&std::isfinite(h)){
                    double scale=MIN(1680.0/w,2250.0/h);
                    size_t width=(size_t)floor(w*scale),height=(size_t)floor(h*scale);
                    if(width>=32&&height>=32&&width<1681&&height<2251) {
                        CGColorSpaceRef rgb=CGColorSpaceCreateDeviceRGB();
                        CGContextRef ctx=CGBitmapContextCreate(NULL,width,height,8,width*4,rgb,kCGImageAlphaNoneSkipLast);
                        CGColorSpaceRelease(rgb);
                        if(ctx){
                            CGRect area=CGRectMake(0,0,width,height);
                            CGContextSetRGBFillColor(ctx,1,1,1,1);
                            CGContextFillRect(ctx,area);
                            CGContextConcatCTM(ctx,CGPDFPageGetDrawingTransform(page,kCGPDFCropBox,area,0,true));
                            CGContextDrawPDFPage(ctx,page);
                            CGImageRef bitmap=CGBitmapContextCreateImage(ctx);
                            if(bitmap){
                                NSData *jpeg=UIImageJPEGRepresentation([UIImage imageWithCGImage:bitmap],0.88);
                                image=[jpeg base64EncodedStringWithOptions:0];
                                CGImageRelease(bitmap);
                            }
                            CGContextRelease(ctx);
                        }
                    }
                }
            }else if(token==self.pdfToken)[NSFileManager.defaultManager removeItemAtURL:file error:NULL];
            if(doc)CGPDFDocumentRelease(doc);
            [self sendPage:job token:token index:i count:(image.length?count:0) image:image];
        }
    });
}
- (void)readPaper:(NSString *)code job:(NSNumber *)job index:(NSInteger)index {
    [self cancelPDF]; NSInteger token=self.pdfToken;
    NSURL *dest=[self paper:code];
    if([NSFileManager.defaultManager fileExistsAtPath:dest.path]) {
        [self render:dest token:token job:job index:index];return;
    }
    NSURL *url=[NSURL URLWithString:[NSString stringWithFormat:@"%@files/P%@.pdf",sourceRoot,code]];
    self.transfer=[self.session downloadTaskWithURL:url completionHandler:^(NSURL *location,NSURLResponse *response,NSError *error){
        if(token!=self.pdfToken)return;
        __block BOOL stored=NO;
        if(!error&&location&&[response isKindOfClass:NSHTTPURLResponse.class]&&[(NSHTTPURLResponse *)response statusCode]==200){
            NSNumber *length=nil;[location getResourceValue:&length forKey:NSURLFileSizeKey error:NULL];
            if(length.longLongValue>100&&length.longLongValue<=67108864){
                NSFileHandle *handle=[NSFileHandle fileHandleForReadingFromURL:location error:NULL];
                NSData *signature=[handle readDataUpToLength:5 error:NULL];
                [handle closeAndReturnError:nil];
                if([signature isEqualToData:[@"%PDF-" dataUsingEncoding:NSASCIIStringEncoding]]){
                    dispatch_sync(self.pages,^{
                        if(token!=self.pdfToken)return;
                        stored=[NSFileManager.defaultManager moveItemAtURL:location toURL:dest error:NULL];
                    });
                }
            }
        }
        if(stored)[self render:dest token:token job:job index:index];
        else [self sendPage:job token:token index:0 count:0 image:nil];
    }];
    [self.transfer resume];
}
- (void)stopReview:(BOOL)notify {
    ++self.reviewToken;
    [self.inference cancelAllOperations];
    if(notify&&self.activeReview)self.reply(@"receiveCorrection",@[self.activeReview,@(-2),@""]);
    self.activeReview=nil;
}
- (void)correct:(NSNumber *)job sentences:(NSArray *)sentences {
    [self stopReview:NO];
    NSInteger token=self.reviewToken;
    if(![sentences isKindOfClass:NSArray.class]||sentences.count<1||sentences.count>36){
        self.reply(@"receiveCorrection",@[job,@(-2),@""]);return;
    }
    self.activeReview=job;
    NSString *model=[NSBundle.mainBundle.resourcePath stringByAppendingPathComponent:@"model"];
    [self.inference addOperationWithBlock:^{
        if(token!=self.reviewToken)return;
        BOOL ok=NO;
        try {
            shijie::GrammarEngine engine(model.fileSystemRepresentation);
            for(NSUInteger i=0;i<sentences.count;i++) {
                @autoreleasepool {
                    if(token!=self.reviewToken)return;
                    NSString *text=sentences[i];
                    if(![text isKindOfClass:NSString.class])break;
                    NSString *answer=@"";
                    if(text.length<=500){
                        NSString *normalized=[text.precomposedStringWithCompatibilityMapping stringByReplacingOccurrencesOfString:@"’" withString:@"'"];
                        auto out=engine.correct(normalized.UTF8String,[self,token]{return self.reviewToken!=token;});
                        answer=[NSString stringWithUTF8String:out.c_str()]?:@"";
                    }
                    dispatch_async(dispatch_get_main_queue(),^{
                        if(token==self.reviewToken)self.reply(@"receiveCorrection",@[job,@(i),answer]);
                    });
                }
            }
            ok=YES;
        } catch(...) {ok=NO;}
        dispatch_async(dispatch_get_main_queue(),^{
            if(token==self.reviewToken){
                self.activeReview=nil;
                self.reply(@"receiveCorrection",@[job,@(ok?-1:-2),@""]);
            }
        });
    }];
}
- (void)handle:(NSString *)cmd args:(NSArray *)args {
    if([cmd isEqual:@"cancelPage"]){[self cancelPDF];return;}
    if([cmd isEqual:@"cancelReview"]){[self stopReview:NO];return;}
    if([cmd isEqual:@"review"] && args.count==2 && number(args[0])){
        [self correct:args[0] sentences:args[1]];return;
    }
    if([cmd isEqual:@"showPage"]&&args.count==3&&number(args[0])&&period(args[1])&&number(args[2])){
        [self readPaper:args[1] job:args[0] index:[args[2] integerValue]];return;
    }
    if(!period(args.firstObject))return;
    NSString *code=args[0];
    if([cmd isEqual:@"removePaper"]){
        [self cancelPDF];
        NSURL *path=[self paper:code];
        dispatch_sync(self.pages,^{[NSFileManager.defaultManager removeItemAtURL:path error:NULL];});
    }else if([cmd isEqual:@"source"] && args.count==2){
        BOOL audio=[args[1] isEqual:@"audio"];
        if(audio&&code.integerValue<201203)return;
        NSString *target=audio?[NSString stringWithFormat:@"files/P%@.wma",code]:[NSString stringWithFormat:@"papers/P%@.html",code];
        NSURL *url=[NSURL URLWithString:[sourceRoot stringByAppendingString:target]];
        [UIApplication.sharedApplication openURL:url options:@{} completionHandler:^(BOOL opened){
            if(!opened)self.reply(@"showMessage",@[@"无法打开原站，请检查浏览器设置。"]);
        }];
    }
}
- (void)pause { [self stopReview:YES]; }
- (void)close {
    [self cancelPDF];[self stopReview:NO];
    [self.session invalidateAndCancel];
}
@end
