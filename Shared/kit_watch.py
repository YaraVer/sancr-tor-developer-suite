"""SancrKit only. take() returns dirty relative paths, or None to request reconciliation."""
import ctypes as C
import sys,os,struct
from pathlib import Path

class Notifications:
 def __init__(self,root):
  self.root=root
  self.fd=None
  self.event=None
  if sys.platform.startswith("linux"):
   self.lib=C.CDLL(None,use_errno=True)
   self.names={}
   fd=self.lib.inotify_init1(os.O_NONBLOCK|os.O_CLOEXEC)
   if fd<0:raise OSError(C.get_errno(),'inotify')
   self.fd=fd
  elif os.name=="nt":
   self._windows()
  else:raise OSError("no directory notifications")
 def add(self,path):
  if os.name=='nt':return
  # MODIFY ATTRIB CLOSE_WRITE MOVE_FROM/TO CREATE DELETE DELETE_SELF MOVE_SELF
  wd=self.lib.inotify_add_watch(self.fd,os.fsencode(path),0x00000fce)
  if wd<0:raise OSError(C.get_errno(),str(path))
  self.names[wd]=path
 def take(self):
  if os.name=='nt':return self._poll()
  dirty=set()
  while True:
   try:buf=os.read(self.fd,65536)
   except BlockingIOError:return dirty
   if not buf:return None
   i=0
   while i<len(buf):
    wd,flags,_,size=struct.unpack_from('=iIII',buf,i);i+=16
    if wd not in self.names or flags&0x4000ec00 or not size:return None
    dirty.add(self.names[wd]/os.fsdecode(buf[i:i+size].split(b'\0',1)[0]))
    i+=size
 def _windows(self):
  import ctypes.wintypes as W
  H,D,V=W.HANDLE,W.DWORD,C.c_void_p
  class OVERLAPPED(C.Structure):
   _fields_=[('internal',C.c_size_t),('high',C.c_size_t),('offset',D),('upper',D),('event',H)]
  self.k=C.WinDLL('kernel32',use_last_error=True)
  def api(name,ret,*args):
   f=getattr(self.k,name);f.restype=ret;f.argtypes=args
  api('CreateFileW',H,W.LPCWSTR,D,D,V,D,D,H)
  api('CreateEventW',H,V,W.BOOL,W.BOOL,W.LPCWSTR)
  api('CloseHandle',W.BOOL,H)
  api('ResetEvent',W.BOOL,H)
  api('WaitForSingleObject',D,H,D)
  api('ReadDirectoryChangesW',W.BOOL,H,V,D,W.BOOL,D,V,V,V)
  api('GetOverlappedResult',W.BOOL,H,V,V,W.BOOL)
  api('CancelIoEx',W.BOOL,H,V)
  h=self.k.CreateFileW(str(self.root),1,7,None,3,0x42000000,None)
  if h==V(-1).value:raise C.WinError(C.get_last_error())
  self.fd=h
  self.pending=False
  self.event=self.k.CreateEventW(None,True,False,None)
  if not self.event:raise C.WinError(C.get_last_error())
  self.block=C.create_string_buffer(32768)
  self.ov=OVERLAPPED()
  self.ov.event=self.event
  self._arm()
 def _arm(self):
  self.k.ResetEvent(self.event)
  # File and directory names, attributes, size, last write, creation and security.
  self.pending=bool(self.k.ReadDirectoryChangesW(self.fd,self.block,len(self.block),True,0x15f,None,C.byref(self.ov),None))
  if not self.pending:raise C.WinError(C.get_last_error())
 def _poll(self):
  dirty=set()
  for _ in range(64):
   code=self.k.WaitForSingleObject(self.event,0)
   if code==258:return dirty
   if code!=0:return None
   n=C.c_uint32()
   ok=self.k.GetOverlappedResult(self.fd,C.byref(self.ov),C.byref(n),False)
   self.pending=False
   if not ok or not n.value:return None
   buf=self.block.raw[:n.value]
   self._arm()
   i=0
   while True:
    if i+12>len(buf):return None
    step,action,size=struct.unpack_from('<III',buf,i)
    if i+12+size>len(buf) or not size or size%2:return None
    rel=Path(buf[i+12:i+12+size].decode("utf-16-le","surrogatepass"))
    if rel.anchor or '..' in rel.parts:return None
    dirty.add(self.root/rel)
    if not step:break
    if step<12+size:return None
    i+=step
  return None
 def close(self):
  if self.fd is None:return
  if os.name=='nt':
   if self.pending:
    self.k.CancelIoEx(self.fd,C.byref(self.ov))
    self.k.GetOverlappedResult(self.fd,C.byref(self.ov),C.byref(C.c_uint32()),True)
    self.pending=False
   if self.event:self.k.CloseHandle(self.event)
   self.k.CloseHandle(self.fd)
  else:os.close(self.fd)
  self.fd=None
 def __del__(self):
  self.close()
