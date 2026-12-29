/* Kit-specific, no change to the shared launcher or Manager. */
#ifndef SANCR_PICKER
#define SANCR_PICKER
#endif
#define wWinMain suite_main
#include "../../Shared/start.c"
#undef wWinMain
static int choose_html(void){
 HRESULT hr=CoInitializeEx(NULL,COINIT_APARTMENTTHREADED|COINIT_DISABLE_OLE1DDE);
 if(FAILED(hr))return 11;
 IFileOpenDialog *dialog=NULL;
 IShellItem *item=NULL;PWSTR path=NULL;
 hr=CoCreateInstance(&CLSID_FileOpenDialog,NULL,CLSCTX_INPROC_SERVER,&IID_IFileOpenDialog,(void **)&dialog);
 FILEOPENDIALOGOPTIONS flags=0;
 COMDLG_FILTERSPEC types[]={{L"HTML",L"*.html;*.htm"}};
 if(SUCCEEDED(hr))hr=IFileOpenDialog_GetOptions(dialog,&flags);
 if(SUCCEEDED(hr))hr=IFileOpenDialog_SetOptions(dialog,flags|FOS_FORCEFILESYSTEM|FOS_FILEMUSTEXIST|FOS_PATHMUSTEXIST|FOS_NOCHANGEDIR|FOS_DONTADDTORECENT);
 if(SUCCEEDED(hr))hr=IFileOpenDialog_SetFileTypes(dialog,1,types);
 if(SUCCEEDED(hr)){
  int n=0;LPWSTR *av=CommandLineToArgvW(GetCommandLineW(),&n);
  if(av)initial_folder(dialog,n,av);
  IFileOpenDialog_SetTitle(dialog,L"SancrKit · HTML");
  hr=IFileOpenDialog_Show(dialog,NULL);
 }
 if(SUCCEEDED(hr))hr=IFileOpenDialog_GetResult(dialog,&item);
 if(SUCCEEDED(hr))hr=IShellItem_GetDisplayName(item,SIGDN_FILESYSPATH,&path);
 if(SUCCEEDED(hr)){
  DWORD bytes=(DWORD)(wcslen(path)*sizeof(WCHAR)),written=0;
  if(!bytes||!WriteFile(GetStdHandle(STD_OUTPUT_HANDLE),path,bytes,&written,NULL)||written!=bytes)hr=E_FAIL;
 }
 if(path)CoTaskMemFree(path);
 if(item)IShellItem_Release(item);
 if(dialog)IFileOpenDialog_Release(dialog);
 CoUninitialize();
 return hr==HRESULT_FROM_WIN32(ERROR_CANCELLED)?0:(int)hr;
}
int WINAPI wWinMain(HINSTANCE h,HINSTANCE old,PWSTR args,int n){
 if(!wcsncmp(args,L"--pick-html",11)&&(args[11]==L' '||args[11]==0))return choose_html();
 return suite_main(h,old,args,n);
}
