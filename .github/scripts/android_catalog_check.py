"""Verify that the installed Android build loads the public staging catalog."""
import re
import subprocess
import time
import xml.etree.ElementTree as ET


def adb(*args):
    return subprocess.check_output(["adb", "shell", *args], text=True, timeout=15)


def find_label(label, *, tap=False, scroll=False):
    for attempt in range(15):
        adb("uiautomator", "dump", "/sdcard/catalog.xml")
        root = ET.fromstring(adb("cat", "/sdcard/catalog.xml"))
        for node in root.iter("node"):
            labels = [node.get("text", ""), node.get("content-desc", "")]
            if any(label in value for value in labels):
                x1, y1, x2, y2 = map(int, re.findall(r"\d+", node.attrib["bounds"]))
                if x2 <= x1 or y2 <= y1:
                    continue
                if tap:
                    adb("input", "tap", str((x1 + x2) // 2), str((y1 + y2) // 2))
                return
        if scroll and attempt > 1:
            bounds = list(root.iter("node"))[0].attrib["bounds"]
            _, _, w, h = map(int, re.findall(r"\d+", bounds))
            adb("input", "swipe", str(w // 2), str(h * 3 // 4),
                str(w // 2), str(h // 3), "350")
        time.sleep(0.6)
    print([(n.get("text"), n.get("content-desc")) for n in root.iter("node")
           if n.get("text") or n.get("content-desc")], flush=True)
    print(subprocess.run(["adb", "logcat", "-d", "-s", "AndroidRuntime:E", "ReactNativeJS:E"],
                         capture_output=True, text=True).stdout[-5000:], flush=True)
    raise AssertionError("Android screen did not show " + label)


find_label("O‘tkazib yuborish", tap=True)
find_label("Boshqa", tap=True, scroll=True)
find_label("Barcha xizmatlar")
find_label("Ta’lim", tap=True, scroll=True)
find_label("Repetitorlar", tap=True, scroll=True)
# The empty-state message is rendered only after the HTTP request succeeds.
# A populated directory instead exposes its verified partner rows.
for _ in range(20):
    adb("uiautomator", "dump", "/sdcard/catalog.xml")
    screen = adb("cat", "/sdcard/catalog.xml")
    if "Hozircha takliflar yo‘q" in screen or "Faol hamkor" in screen:
        print("Android opened Education > Tutors and loaded the staging catalog")
        break
    if "Ma’lumotlar yuklanmadi" in screen or "Hamkorlar katalogi hali ulanmagan" in screen:
        raise AssertionError("Android could not reach the staging catalog")
    time.sleep(1)
else:
    raise AssertionError("Catalog response did not appear")

adb("input", "keyevent", "4")
find_label("Repetitorlar", scroll=True)
adb("input", "keyevent", "4")
find_label("Barcha xizmatlar")

find_label("Asosiy", tap=True)
find_label("Taksi", tap=True, scroll=True)
find_label("Taksi xizmatini ochish", tap=True)
for _ in range(12):
    activity = adb("dumpsys", "activity", "activities")
    if "bir-qadam-git-feature-mobile-regiona-400628-sk1py-cmds-projects.vercel.app/services/transport" in activity:
        print("Android opened the configured city taxi service")
        break
    time.sleep(1)
else:
    raise AssertionError("Taxi service browser intent was not observed")
