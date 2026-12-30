#import <Foundation/Foundation.h>
typedef void (^SJReply)(NSString *name, NSArray *args);
@interface StudyServices : NSObject
- (instancetype)initWithReply:(SJReply)reply;
- (NSArray<NSString *> *)cacheList;
- (void)handle:(NSString *)command args:(NSArray *)args;
- (void)pause;
- (void)close;
@end
