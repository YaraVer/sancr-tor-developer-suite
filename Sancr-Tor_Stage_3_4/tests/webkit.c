#include <stdio.h>
#include <stdlib.h>
typedef void*P;
extern void gtk_init(P,P),gtk_main(),gtk_main_quit(),gtk_container_add(P,P),gtk_window_set_default_size(P,int,int),gtk_widget_show_all(P);
extern P gtk_window_new(int),webkit_web_view_new(),webkit_web_view_evaluate_javascript_finish(P,P,P),jsc_value_to_string(P);
extern void webkit_web_view_load_uri(P,char*),webkit_web_view_evaluate_javascript(P,char*,long,P,P,P,P,P);
extern int g_timeout_add(int,P,P),g_signal_connect_data(P,char*,P,P,P,int);
P view; char buf[64000];
P mainWindow; extern void gtk_window_resize(P,int,int);
extern void webkit_web_view_get_snapshot(P,int,int,P,P,P);
extern P webkit_web_view_get_snapshot_finish(P,P,P);
extern int cairo_surface_write_to_png(P,char*);
extern void cairo_surface_destroy(P);
#include <string.h>
int exitcode=1;
static int outstanding=0;
void capture(P v,P res,P data){
 P img=webkit_web_view_get_snapshot_finish(v,res,NULL);
 if(img){
  fprintf(stderr,"SNAP %s %d\n",(char*)data,cairo_surface_write_to_png(img,(char*)data));cairo_surface_destroy(img);
 }
 outstanding=0;
 free(data);
}
void result(P v,P res,P data){
 outstanding=0;
 P err=NULL;P value=webkit_web_view_evaluate_javascript_finish(v,res,&err);
 if(value){
  char*s=jsc_value_to_string(value);
  int w,h;if(sscanf(s,"resize %d %d",&w,&h)==2)gtk_window_resize(mainWindow,w,h);
  printf("RESULT %s\n",s);
  if(!strncmp(s,"snap-",5)&&!strchr(s,'/')){outstanding=1;webkit_web_view_get_snapshot(v,0,0,NULL,capture,strdup(s));}
  if(!strncmp(s,"DONE",4))exitcode=0;
  if(!strncmp(s,"DONE",4)||!strncmp(s,"FAIL",4))gtk_main_quit();
 }else if(err)printf("ERROR %s\n",((char**)err)[1]);
 fflush(stdout);
}
int run(P data){if(outstanding)return 1;outstanding=1;webkit_web_view_evaluate_javascript(view,buf,-1,NULL,NULL,NULL,result,NULL);return 1;}
void loaded(P v,int event){fprintf(stderr,"Loaded %d\n",event);if(event==3)g_timeout_add(350,run,NULL);}
void ended(P v,int reason){fprintf(stderr,"Terminated %d\n",reason);gtk_main_quit();}
int main(int argc,char **argv){
 if(argc!=2)return 2;fread(buf,1,sizeof(buf)-1,stdin);gtk_init(NULL,NULL);
 P w=gtk_window_new(0);mainWindow=w;gtk_window_set_default_size(w,getenv("WIDTH")?atoi(getenv("WIDTH")):1366,getenv("HEIGHT")?atoi(getenv("HEIGHT")):768);
 view=webkit_web_view_new();
 g_signal_connect_data(view,"load-changed",loaded,NULL,NULL,0);g_signal_connect_data(view,"web-process-terminated",ended,NULL,NULL,0);
 gtk_container_add(w,view);gtk_widget_show_all(w);
 webkit_web_view_load_uri(view,argv[1]);gtk_main();return exitcode;}
