# Night Camp Wiki Database & Dashboard

ฐานข้อมูลเกม **Night Camp** (Season 2 · `SS2 · v0.2`) ที่กวาดและจัดโครงสร้างจาก [play.nightcamp.app/wiki](https://play.nightcamp.app/wiki/index.html) พร้อม **Interactive Dashboard (ไทย / English)** และชุดข้อมูลพร้อมใช้งานทั้ง **JSON** และ **CSV (UTF-8 BOM สำหรับ Excel)**

---

## 🌐 Interactive Dashboard (GitHub Pages & Local)

- **GitHub Pages URL:** `https://kanoongammy.github.io/ggggggggggggggggggggggddddd/`
  > หากลิงก์ยังไม่เปิดใช้งาน ให้เข้าไปที่ GitHub Repository → **Settings** → **Pages** → **Source: Deploy from a branch** → เลือก **`main` / `/ (root)`** แล้วกด **Save**
- **เปิดดูบนเครื่อง (Local Preview):**
  ```bash
  python -m http.server 8000
  ```
  แล้วเปิด `http://localhost:8000/` (หรือเปิด `index.html` โดยตรง)

### ฟีเจอร์ใน Dashboard (`index.html` + `app.js` + `styles.css`)
- **สลับภาษา ไทย (TH) / English (EN)** ได้ทันทีทุกหน้าและในหน้าต่างรายละเอียด (ใช้พจนานุกรมภาษาไทย 11,550 รายการจากตัวเกมจริง)
- **Global Search (`Ctrl+K`)**: ค้นหามอนสเตอร์ อาวุธ ไอเทม อาชีพ สกิล แผนที่ วัตถุดิบ และรูนพร้อมกัน
- **16 หมวดหมู่หลัก**:
  1. **Overview & Stats** — ภาพรวม KPI, ทางลัดเริ่มด่วน, กราฟสัดส่วนไอเทม/ธาตุ/เกราะ, อันดับบอส HP สูงสุด, มอนสเตอร์ EXP สูงสุด และกราฟ EXP Lv 1–98
  2. **Price & Farm Filter (ฟาร์มเงิน & กรองราคา)** — ตัวกรองรวมทุกหมวด (ไอเทม/อาวุธดรอป วัตถุดิบดรอป การ์ด ปลา แร่ ไม้ พืชผัก ของหลอม อาหาร รูน) กรองตามราคา เลเวล แมพ ธาตุ % ดรอป ช่วงเวลาตกปลา/ขั้นเบ็ด พร้อมหน้า **วิเคราะห์กำไรคราฟต์/หลอมแร่ & Work Orders**
  3. **High-Value Drops (ของดรอปแพง + เรทสูง)** — จัดอันดับของดรอปขายลุงโกโก้ได้จริงตาม `EV/Kill` และ `Coin/1k HP`
  4. **Build Guides (คู่มือบิลด์)** — แนะนำอาวุธ ชุด เซ็ต รูน การ์ด เรลิก และคีย์สโตนตามอาชีพ (**Archmage · Auto-Spell** และ **Paladin / Dawn Warden · กระบอง Mace**) พร้อมกรอบสรุปเมื่อชี้เมาส์
  5. **Cooking & Dishes (ทำอาหาร & เมนูอาหาร)** — สูตรอาหาร บัฟ 30 นาที ค่าปรุง และวัตถุดิบ
  6. **Monsters & Bosses** — ค้นหา กรองบอส/อีลิต/ธาตุ/เผ่า/เกราะ/เลเวล ดูแผนที่เกิด สกิลมอน สถานะ อัตราดรอปจริง การ์ด และเรียงตามเงินเฉลี่ยต่อตัว (`EV/Kill` / `Coin/1k HP`)
  7. **Items & Gear** — อาวุธ ชุด หมวก โล่ เครื่องประดับ พร้อมค่าสเตตัส เกรด/ประเภท โบนัสเซ็ต/เซ็ตบอส สูตรตีอาวุธ และแหล่งดรอปย้อนกลับ (รองรับ Lv Gate)
  8. **Craft Weapons (อาวุธคราฟต์ / Forge)** — แยกหมวดเฉพาะสำหรับสูตรตีอาวุธที่ป๋าหมูหริ่ง 122 ชิ้น ครบทั้ง 30 ประเภท (Grade 1–4) กรองตามสาย/เกรด/เลเวล พร้อมสลับดูแบบการ์ดหรือตารางและคลิกวัตถุดิบดูแหล่งดรอปได้ทันที
  9. **Equipment Sets** — 84 เซ็ตทั่วไป + 6 เซ็ตบอส พร้อมชิ้นส่วนและอาวุธในเซ็ตบอสกดดูรายละเอียดได้
  10. **Jobs & Skills** — 46 อาชีพ + 428 สกิล พร้อมตารางความแรงตามเลเวล รูนที่ใส่ได้ ระยะสกิล และอาวุธเสริมสกิล
  11. **Maps & World** — แผนที่โลก 5 ภูมิภาคแบบปักหมุดคลิกได้ + รายละเอียดมอนสเตอร์ที่เกิด, Map Fit และเควสต์ในแผนที่
  12. **Drop Finder & Materials** — ค้นหาจุดดรอป 5,569 รายการ (กรองแมพ ธาตุ เลเวล % ดรอป ราคา + แสดงคอลัมน์แมพและ Lv Gate) + 1,801 วัตถุดิบ (พร้อมราคาขายปลาจริงจาก `lifeTables.fish`)
  13. **Monster Cards (การ์ดมอนสเตอร์)** — 338 การ์ด Lore Art พร้อมราคาตั้งร้าน (500c / 5,000c) พาสซีฟ (ติดตัวตลอด/โอกาสติด) แมพ และธาตุ
  14. **Runes, Relics & Keystones** — 71 รูน (Tier 1–3, ครบทั้งตารางปกติ/ปืน/ไฟ/เลือดต่ำ/โปรเจกไทล์/ตีปกติอีลิต/เวท Lv70+), 10 เรลิก, 4 คีย์สโตน
  15. **Quests & Life Skills** — 97 เควสต์, 5 สกิลชีวิต, ตารางพืช/ปลา/แร่/ไม้ (พร้อมราคาและตัวกรองครบ), 22 สูตรเตาหลอม
  16. **Season 2 & Export Hub** — Releases ล่าสุด, Patch Notes, Blood Moon, Lore Book, Pets/Mounts/Wings, ตารางแพ้-ชนะธาตุ, ปฏิกิริยาธาตุ, ขัดเงา และปุ่มดาวน์โหลดไฟล์ JSON / CSV ทุกไฟล์

---

## 📊 สรุปข้อมูลที่กวาดได้ (Scraped Dataset Summary)

ข้อมูลจาก `data/db/metadata.json` (`wiki_built_at`: `2026-11-30T13:28:59.244Z`):

| หมวดข้อมูล | จำนวน | JSON (`data/db/`) | CSV (`data/csv/`) |
| :--- | ---: | :--- | :--- |
| **Items & Gear** (อาวุธ/ชุด/หมวก/ประดับ) | 2,176 | [items.json](data/db/items.json) | [items.csv](data/csv/items.csv) |
| **Equipment Sets** (เซ็ตทั่วไป / เซ็ตบอส) | 84 + 6 | [sets.json](data/db/sets.json), [boss_sets.json](data/db/boss_sets.json) | – |
| **Monsters & Bosses** (52 บอส / 118 อีลิต) | 482 | [monsters.json](data/db/monsters.json) | [monsters.csv](data/csv/monsters.csv) |
| **Maps & Regions** (5 ภูมิภาค) | 176 + 5 | [maps.json](data/db/maps.json), [regions.json](data/db/regions.json) | [maps.csv](data/csv/maps.csv) |
| **Jobs & Skills** | 46 / 428 | [jobs.json](data/db/jobs.json), [skills.json](data/db/skills.json) | [jobs.csv](data/csv/jobs.csv), [skills.csv](data/csv/skills.csv) |
| **Materials** | 1,801 | [materials.json](data/db/materials.json) | [materials.csv](data/csv/materials.csv) |
| **Monster Cards** (การ์ด Lore Art) | 338 | [cards.json](data/db/cards.json) | [cards.csv](data/csv/cards.csv) |
| **Flat Drop Index** (Item / Mat / Card / Rune) | 5,569 | [drops.json](data/db/drops.json) | [drops.csv](data/csv/drops.csv) |
| **Quests** | 97 | [quests.json](data/db/quests.json) | [quests.csv](data/csv/quests.csv) |
| **Runes / Relics / Keystones** | 71 / 10 / 4 | [runes_relics_keystones.json](data/db/runes_relics_keystones.json) | [runes.csv](data/csv/runes.csv) |
| **Monster Skills, Lore & Map Fit** | 22 Lore / 15 Skills | [monster_skills_lore.json](data/db/monster_skills_lore.json) | – |
| **Life Skills, Tables & Smelting** | 5 Life / 22 Smelt | [life_smelt.json](data/db/life_smelt.json) | – |
| **Mounts, Wings, Pets & Gacha** | 6 Mounts / 28 Wings / 49 Pets | [mounts_wings_gacha.json](data/db/mounts_wings_gacha.json) | – |
| **Systems & Season 2 Patch** | – | [systems_season2.json](data/db/systems_season2.json) | – |
| **Metadata & Manifest** | 19 Wiki Pages | [metadata.json](data/db/metadata.json) | – |

---

## 🔄 อัปเดตข้อมูลใหม่ (Re-run Scraper)

สคริปต์ [`scraper/scrape_nightcamp.py`](scraper/scrape_nightcamp.py) ใช้ Python 3 standard library ล้วน ไม่ต้องติดตั้ง package เสริม:

```bash
python scraper/scrape_nightcamp.py
```

สคริปต์จะดึง `data/wiki_en.js`, `data/i18n_*.js` (TH/JA/VI/ID/ZH), Sprite Atlases (`assets/atlas/*.webp`), ไอคอนธาตุ และสร้างไฟล์ใน `data/raw/`, `data/db/` และ `data/csv/` ใหม่ทั้งหมด

---

## 🆕 ป้าย NEW / UPDATED (Update Badges)

หลังสเครปข้อมูลใหม่ (python scraper/scrape_nightcamp.py) และ **ก่อน commit** ให้รัน:

```bash
node scraper/mark_new.js          # เทียบกับ commit ล่าสุด (HEAD)
node scraper/mark_new.js 04bf8dc  # หรือเทียบกับ commit / tag ที่ต้องการ
```

สคริปต์จะสร้าง data/new_ids.js เพื่อให้ Dashboard แสดงป้าย **NEW** (ไอเทม วัตถุดิบ รูนใหม่) และ **UPDATED** (มอนสเตอร์ที่ตารางดรอปเปลี่ยน) พร้อมแผง "ของใหม่ในอัปเดตล่าสุด" ในหน้า Overview


---

## 🧭 คู่มือบิลด์ (Build Guides) + กรอบสรุปเมื่อชี้ชื่อ

- เมนู **คู่มือบิลด์** สรุปอาวุธ เซ็ต รูน การ์ด เรลิก และคีย์สโตนที่แนะนำต่ออาชีพ (**Archmage · Auto-Spell** และ **Paladin / Dawn Warden · กระบอง Mace**) ทุกชื่อในหน้าเป็นปุ่มที่กดเปิดรายละเอียดได้
- **ชี้เมาส์ที่ชื่อ** (ขอบเส้นประ หรือปุ่มชื่อไอเทม/รูน/การ์ด/มอน/แมพทั่วเว็บ) จะขึ้นกรอบสรุปสั้นๆ พร้อมปุ่ม *ดูรายละเอียดทั้งหมด* ที่กดได้ (มือถือแตะที่ชื่อเพื่อเปิดรายละเอียด)
