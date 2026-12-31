import re,sys,glob,difflib
for f in sorted(glob.glob('work/n1231_*.align.log')):
    for ln in open(f):
        m=re.match(r'(\w+_\d+)\s+([\d.]+)-\s*([\d.]+)\s+([\d.]+)s\s+(.*?) \| (.*)',ln.rstrip())
        if not m: continue
        r=difflib.SequenceMatcher(None,m.group(5),m.group(6)).ratio()
        if r<0.6: print(f.split('/')[-1][:10],m.group(1),round(r,2),m.group(4),m.group(5),'|',m.group(6))
