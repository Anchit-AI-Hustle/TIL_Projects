"""Configure generated Capacitor projects before native compilation.
Only read access to steps, distance and active energy is requested.
Uses the Python standard library; no paid design or build tools.
"""
import sys, pathlib, plistlib, xml.etree.ElementTree as ET, struct, zlib, math, re
root=pathlib.Path(__file__).resolve().parent
platform=sys.argv[1]
def png(path,size):
    # Consistent concept mark: green field, white heart, green pulse, red plus.
    def segment(x,y,a,b,w):
        dx,dy=b[0]-a[0],b[1]-a[1]
        t=max(0,min(1,((x-a[0])*dx+(y-a[1])*dy)/(dx*dx+dy*dy)))
        return (x-a[0]-t*dx)**2+(y-a[1]-t*dy)**2<=w*w
    rows=[]
    for y in range(size):
        row=bytearray([0])
        for x in range(size):
            u,v=(x+.5)*64/size,(y+.5)*64/size
            color=(24,59,54)
            # Heart silhouette, composed of round lobes and tapered base.
            heart=((u-25)**2+(v-25)**2<=9**2 or (u-39)**2+(v-25)**2<=9**2 or (25<=v<=47 and abs(u-32)<=(47-v)*.79))
            if heart: color=(255,255,255)
            points=[(19,30),(26,30),(29,25),(33,36),(37,30),(44,30)]
            if heart and any(segment(u,v,a,b,1.35) for a,b in zip(points,points[1:])): color=(24,59,54)
            if (49<=u<=54 and 8<=v<=22) or (44.5<=u<=58.5 and 12.5<=v<=17.5): color=(181,46,64)
            row.extend(color)
        rows.append(row)
    def chunk(k,data): return struct.pack(">I",len(data))+k+data+struct.pack(">I",zlib.crc32(k+data)&0xffffffff)
    path.parent.mkdir(parents=True,exist_ok=True)
    path.write_bytes(b"\x89PNG\r\n\x1a\n"+chunk(b"IHDR",struct.pack(">IIBBBBB",size,size,8,2,0,0,0))+chunk(b"IDAT",zlib.compress(b"".join(rows),9))+chunk(b"IEND",b""))
if platform=="android":
    # Health Connect library requires Android 8.0 (API 26); do not override its manifest.
    variables=root/"android/variables.gradle"
    raw=variables.read_text()
    raw,n=re.subn(r"(minSdkVersion\s*=\s*)\d+",lambda m:m.group(1)+str(max(26,int(m.group(0).split("=")[1].strip()))),raw,count=1)
    if n!=1:raise SystemExit("Cannot locate Android minimum SDK")
    variables.write_text(raw)
    android="http://schemas.android.com/apk/res/android"
    tools="http://schemas.android.com/tools"
    ET.register_namespace("android",android);ET.register_namespace("tools",tools)
    path=root/"android/app/src/main/AndroidManifest.xml"
    tree=ET.parse(path);manifest=tree.getroot()
    allowed={"android.permission.health.READ_STEPS","android.permission.health.READ_DISTANCE","android.permission.health.READ_ACTIVE_CALORIES_BURNED"}
    plugin=root/"node_modules/@capgo/capacitor-health/android/src/main/AndroidManifest.xml"
    if not plugin.exists(): raise SystemExit("Health plugin manifest missing")
    found={e.get("{"+android+"}name") for e in ET.parse(plugin).getroot().findall("uses-permission")}
    for name in sorted((found|allowed)-{None}):
        if not name.startswith("android.permission.health."):continue
        for old in manifest.findall("uses-permission"):
            if old.get("{"+android+"}name")==name:manifest.remove(old)
        attrs={"{"+android+"}name":name}
        if name not in allowed:attrs["{"+tools+"}node"]="remove"
        manifest.insert(0,ET.Element("uses-permission",attrs))
    app=manifest.find("application")
    if app is None:raise SystemExit("Missing Android application")
    app.set("{"+android+"}label","Times Health+")
    tree.write(path,encoding="utf-8",xml_declaration=True)
    res=root/"android/app/src/main/res"
    for density,size in [("mdpi",48),("hdpi",72),("xhdpi",96),("xxhdpi",144),("xxxhdpi",192)]:
        for name in ["ic_launcher","ic_launcher_round","ic_launcher_foreground"]:png(res/("mipmap-"+density)/(name+".png"),size)
    # Use branded raster launcher icons instead of the generated adaptive default.
    for folder in res.glob("mipmap-anydpi*"):
        for name in ["ic_launcher.xml","ic_launcher_round.xml"]:
            (folder/name).unlink(missing_ok=True)
elif platform=="ios":
    app=root/"ios/App/App"
    info=app/"Info.plist"
    data=plistlib.loads(info.read_bytes())
    data["CFBundleDisplayName"]="Times Health+"
    data["NSHealthShareUsageDescription"]="Read the steps, distance and active calories you choose to share for your daily activity dashboard."
    data["NSHealthUpdateUsageDescription"]="Times Health+ does not currently write health data."
    info.write_bytes(plistlib.dumps(data))
    (app/"App.entitlements").write_bytes(plistlib.dumps({"com.apple.developer.healthkit":True}))
    import json
    icons=app/"Assets.xcassets/AppIcon.appiconset"
    icons.mkdir(parents=True,exist_ok=True)
    png(icons/"AppIcon.png",1024)
    (icons/"Contents.json").write_text(json.dumps({"images":[{"filename":"AppIcon.png","idiom":"universal","platform":"ios","size":"1024x1024"}],"info":{"author":"xcode","version":1}}))
else:raise SystemExit("Specify android or ios")
