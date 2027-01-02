#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""多平台主题资产同步与漂移校验（唯一真源 = 本仓库 design/ + assets/）。

架构：设计资产收敛在父库 foyege-malfoy-theme，各平台适配包保持独立、
各自自带生成后的资产副本（不跨共享存储挂载做运行时依赖）。

用法：
  python3 tools/build.py --check                 # 校验所有平台是否与真源一致（CI 可跑）
  python3 tools/build.py --sync                  # 从真源同步所有平台
  python3 tools/build.py --sync --target dsh     # 只同步 DSH（lib/client.js 常量）
  python3 tools/build.py --sync --target workbuddy  # 只同步 WorkBuddy 皮肤仓库
  python3 tools/build.py --workbuddy-root /path/to/patronus-night --sync

WorkBuddy 仓库路径默认取环境变量 PATRONUS_NIGHT_ROOT，否则按同级目录 ../patronus-night 推断；
同步产物 design_generated.py 直接写入 WorkBuddy 仓库，运行时零外部依赖。
"""
import argparse
import hashlib
import json
import os
import re
import shutil
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
DESIGN = ROOT / "design"
ASSETS = ROOT / "assets"
CLIENT_JS = ROOT / "lib" / "client.js"
DEFAULT_WB_ROOT = Path(
    os.environ.get("PATRONUS_NIGHT_ROOT") or (ROOT.parent / "patronus-night")
)


def load_json(path):
    with open(path, encoding="utf-8") as f:
        return json.load(f)


def sha256(path):
    h = hashlib.sha256()
    with open(path, "rb") as f:
        for chunk in iter(lambda: f.read(1 << 20), b""):
            h.update(chunk)
    return h.hexdigest()


def wallpaper_hashes():
    return {f"wall-{i}.png": sha256(ASSETS / f"wall-{i}.png") for i in range(1, 5)}


def palette_data(pal):
    """去掉以 $ 开头的说明性元字段，只保留真实色值。"""
    return {k: v for k, v in pal.items() if not k.startswith("$")}


# ── DSH：surgical 同步 lib/client.js 中标记的常量 ─────────────────────
def dsh_constants(brand, pal):
    """返回 DSH lib/client.js 中需要同步的常量 (名, 值) 列表。"""
    return [
        ("ASSET_V", brand["wallpaper"]["assetVersion"]),
        ("APRICOT", pal["accent"]["apricot"]),
        ("APRICOT_HI", pal["accent"]["apricotHi"]),
        ("INK", pal["ink"]),
        ("TEXT", pal["text"]["primary"]),
        ("TEXT_2", pal["text"]["secondary"]),
        ("TEXT_3", pal["text"]["tertiary"]),
        ("TEXT_DIM", pal["text"]["dim"]),
        ("NIGHT", pal["night"]),
        ("VERSION", brand["version"]),
    ]


SOCIALS_RE = re.compile(r"    const SOCIALS = \[\n(?:.*\n)*?    \]\n")


def js_str(s):
    return "'" + s.replace("'", "\\'") + "'"


def dsh_socials_block(brand):
    rows = "\n".join(
        "      { label: %s, url: %s, href: %s, title: %s },"
        % tuple(js_str(s[k]) for k in ("label", "url", "href", "title"))
        for s in brand["socials"]
    )
    return "    const SOCIALS = [\n" + rows + "\n    ]\n"


LABEL_EN_RE = re.compile(r"    const LABEL_EN = \{[^}]*\}\n")


def dsh_label_en_block(brand):
    rows = "\n".join(
        "      %s: %s," % (js_str(s["label"]), js_str(s.get("labelEn", s["label"])))
        for s in brand["socials"]
    )
    return "    const LABEL_EN = {\n" + rows + "\n    }\n"


def dsh_const_pattern(key):
    return re.compile(r"^(    const " + re.escape(key) + r" = )'[^']*'(.*)$", re.M)


def dsh_check(brand, pal, errors):
    src = CLIENT_JS.read_text(encoding="utf-8")
    for key, val in dsh_constants(brand, pal):
        m = dsh_const_pattern(key).search(src)
        if not m:
            errors.append(f"DSH lib/client.js 缺少常量 {key}（锚点漂移）")
        elif m.group(1) and f"'{val}'" not in m.group(0):
            errors.append(f"DSH 常量 {key}={m.group(0).strip().split('=', 1)[1].strip()} 与真源 {val} 不一致")
    m = SOCIALS_RE.search(src)
    want = dsh_socials_block(brand)
    if not m or m.group(0) != want:
        errors.append("DSH lib/client.js 的 SOCIALS 与 design/brand.json 不一致")
    m = LABEL_EN_RE.search(src)
    if not m or m.group(0) != dsh_label_en_block(brand):
        errors.append("DSH lib/client.js 的 LABEL_EN 与 design/brand.json 不一致")
    # 轮播节奏
    if f"const FADE_MS = {brand['wallpaper']['fadeMs']}" not in src:
        errors.append(f"DSH FADE_MS 应为 {brand['wallpaper']['fadeMs']}")
    if f"const STEP_MS = {brand['wallpaper']['stepMs']}" not in src:
        errors.append(f"DSH STEP_MS 应为 {brand['wallpaper']['stepMs']}")
    # package.json 版本
    pkg = load_json(ROOT / "package.json")
    if pkg["version"] != brand["version"]:
        errors.append(f"package.json version={pkg['version']} 与 brand.json={brand['version']} 不一致")
    # 壁纸哈希
    for name, digest in wallpaper_hashes().items():
        if sha256(ASSETS / name) != digest:
            errors.append(f"壁纸 {name} 与真源哈希不一致")


def dsh_sync(brand, pal, changed):
    src = CLIENT_JS.read_text(encoding="utf-8")
    orig = src
    # 逐条替换常量值，保留行尾注释
    for key, val in dsh_constants(brand, pal):
        pat = dsh_const_pattern(key)
        src, n = pat.subn(lambda m, v=val: f"{m.group(1)}'{v}'{m.group(2)}", src)
        if n != 1:
            raise RuntimeError(f"DSH 常量锚点异常：{key} 命中 {n} 次")
    # SOCIALS 块
    src, n = SOCIALS_RE.subn(lambda _m: dsh_socials_block(brand), src, count=1)
    if n != 1:
        raise RuntimeError("DSH SOCIALS 块锚点未命中")
    # LABEL_EN 块
    src, n = LABEL_EN_RE.subn(lambda _m: dsh_label_en_block(brand), src, count=1)
    if n != 1:
        raise RuntimeError("DSH LABEL_EN 块锚点未命中")
    # 轮播节奏
    for key, val in (("FADE_MS", brand["wallpaper"]["fadeMs"]), ("STEP_MS", brand["wallpaper"]["stepMs"])):
        pat = re.compile(r"^      const " + key + r" = \d+$", re.M)
        src, n = pat.subn(f"      const {key} = {val}", src)
        if n != 1:
            raise RuntimeError(f"DSH 轮播常量锚点异常：{key} 命中 {n} 次")
    if src != orig:
        CLIENT_JS.write_text(src, encoding="utf-8")
        changed.append("DSH lib/client.js 常量已按真源同步")
    # package.json 版本
    pkg_path = ROOT / "package.json"
    pkg = load_json(pkg_path)
    if pkg["version"] != brand["version"]:
        pkg["version"] = brand["version"]
        pkg_path.write_text(json.dumps(pkg, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
        changed.append(f"package.json version → {brand['version']}")


# ── WorkBuddy：生成自包含常量模块 + 同步壁纸 ──────────────────────────
def wb_credit_lines(brand, lang="zh"):
    """html::after 静态兜底角标文案：标题 + 各社交站点 + GitHub 行 + 点 Star 的心心行 + 版本号。
    中文版沿用旧文案（B站 label）；英文版站点用 labelEn，文案取 i18n.en。"""
    github = brand["github"]
    en = lang == "en"
    lines = [brand["creditTitle"]]
    lines += [f"{s.get('labelEn', s['label']) if en else s['label']} {s['url']}" for s in brand["socials"]]
    lines += [f"{github['label']} {github['url']}"]
    star = github.get("starTextEn") if en else github["starText"]
    lines += [f"♥ {star}", f"v{brand['version']}"]
    return "\\A ".join(lines)


def wb_rows(socials, en=False):
    """SOCIALS 行元组 (label, url, href, title)。英文版 label/title 用 labelEn/titleEn（无则回退）。"""
    return [
        tuple(
            (
                s.get("labelEn", s["label"]) if (en and k == "label")
                else s.get("titleEn", s["title"]) if (en and k == "title")
                else s[k]
            )
            for k in ("label", "url", "href", "title")
        )
        for s in socials
    ]


def wb_generated_source(brand, pal, hashes):
    socials = brand["socials"]
    credit_lines = wb_credit_lines(brand)
    credit_lines_en = wb_credit_lines(brand, "en")
    rows = "\n".join(
        "    (%s, %s, %s, %s),"
        % tuple(json.dumps(v, ensure_ascii=False) for v in row)
        for row in wb_rows(socials)
    )
    rows_en = "\n".join(
        "    (%s, %s, %s, %s),"
        % tuple(json.dumps(v, ensure_ascii=False) for v in row)
        for row in wb_rows(socials, en=True)
    )
    i18n = brand.get("i18n", {})
    return f'''#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""由父库 foyege-malfoy-theme/tools/build.py 自动生成 —— 请勿手改。

唯一真源：父库 design/brand.json、design/palette.json、assets/wall-*.png。
本文件随 WorkBuddy 皮肤仓库一并分发，运行时零外部依赖（不读共享存储）。
改资产时：在父库改 design/*.json → 跑 python3 tools/build.py --sync。
"""
VERSION = {json.dumps(brand["version"], ensure_ascii=False)}
CREDIT_TITLE = {json.dumps(brand["creditTitle"], ensure_ascii=False)}
PKG = {json.dumps(brand["package"], ensure_ascii=False)}
REGISTRY_LATEST = {json.dumps(brand["registryLatest"], ensure_ascii=False)}
PKG_URL = {json.dumps(brand["pkgUrl"], ensure_ascii=False)}
RELEASES_URL = {json.dumps(brand["releasesUrl"], ensure_ascii=False)}

# WorkBuddy 适配包的 GitHub 仓库入口 + 点 Star 引导（心形按钮与 GitHub 行同 href）
GITHUB = {json.dumps(brand["github"], ensure_ascii=False, indent=4)}

# 中文（默认）作者主页行：label 沿用旧文案（B站）
SOCIALS = [
{rows}
]

# 英文作者主页行：label 用 labelEn（Bilibili），文案见 I18N["en"]
SOCIALS_EN = [
{rows_en}
]

# 角标中英文两套界面文案（父库 brand.json 的 i18n）
I18N = {json.dumps(i18n, ensure_ascii=False, indent=4)}

# html::after 静态兜底角标文案（每站点一行 + 版本号）；_EN 为英文版
CREDIT_CSS_CONTENT = {json.dumps(credit_lines, ensure_ascii=False)}
CREDIT_CSS_CONTENT_EN = {json.dumps(credit_lines_en, ensure_ascii=False)}

# 调色板（供皮肤生成脚本引用，避免与父库漂移）
PALETTE = {json.dumps(palette_data(pal), ensure_ascii=False, indent=4)}

# 4 张壁纸 SHA256（漂移校验用；与父库 assets/wall-*.png 一致）
WALL_SHA256 = {json.dumps(hashes, ensure_ascii=False, indent=4)}
'''


def wb_check(wb_root, brand, pal, hashes, errors):
    gen = wb_root / "tools" / "design_generated.py"
    if not gen.is_file():
        errors.append(f"WorkBuddy 缺少 design_generated.py：{gen}（跑 --sync 生成）")
        return
    txt = gen.read_text(encoding="utf-8")
    # 用受限命名空间执行纯常量模块，取回实际值比对
    ns = {}
    exec(compile(txt, str(gen), "exec"), ns)
    if ns.get("VERSION") != brand["version"]:
        errors.append(f"WorkBuddy VERSION={ns.get('VERSION')} 与真源 {brand['version']} 不一致")
    if ns.get("CREDIT_TITLE") != brand["creditTitle"]:
        errors.append("WorkBuddy CREDIT_TITLE 与真源不一致")
    if ns.get("SOCIALS") != [tuple(s[k] for k in ("label", "url", "href", "title")) for s in brand["socials"]]:
        errors.append("WorkBuddy SOCIALS 与真源不一致")
    if ns.get("SOCIALS_EN") != wb_rows(brand["socials"], en=True):
        errors.append("WorkBuddy SOCIALS_EN 与真源不一致")
    if ns.get("I18N") != brand.get("i18n", {}):
        errors.append("WorkBuddy I18N 与真源 design/brand.json 的 i18n 不一致")
    if ns.get("GITHUB") != brand["github"]:
        errors.append("WorkBuddy GITHUB 与真源 design/brand.json 的 github 不一致")
    if ns.get("CREDIT_CSS_CONTENT") != wb_credit_lines(brand):
        errors.append("WorkBuddy CREDIT_CSS_CONTENT 与真源不一致")
    if ns.get("CREDIT_CSS_CONTENT_EN") != wb_credit_lines(brand, "en"):
        errors.append("WorkBuddy CREDIT_CSS_CONTENT_EN 与真源不一致")
    if ns.get("WALL_SHA256") != hashes:
        errors.append("WorkBuddy 壁纸哈希与父库不一致（跑 --sync 同步壁纸）")
    if ns.get("PALETTE") != palette_data(pal):
        errors.append("WorkBuddy PALETTE 与真源不一致")
    # 壁纸文件实体
    wdir = wb_root / "preview" / "wallpapers"
    for name, digest in hashes.items():
        p = wdir / name
        if not p.is_file() or sha256(p) != digest:
            errors.append(f"WorkBuddy 壁纸文件 {name} 缺失或与父库不一致")


def wb_sync(wb_root, brand, pal, hashes, changed):
    wdir = wb_root / "preview" / "wallpapers"
    wdir.mkdir(parents=True, exist_ok=True)
    for name in hashes:
        src = ASSETS / name
        dst = wdir / name
        if not dst.is_file() or sha256(dst) != hashes[name]:
            shutil.copyfile(src, dst)
            changed.append(f"WorkBuddy 壁纸 {name} 已同步")
    gen = wb_root / "tools" / "design_generated.py"
    want = wb_generated_source(brand, pal, hashes)
    if not gen.is_file() or gen.read_text(encoding="utf-8") != want:
        gen.write_text(want, encoding="utf-8")
        changed.append("WorkBuddy tools/design_generated.py 已生成")


def main():
    ap = argparse.ArgumentParser(description="多平台主题资产同步与漂移校验")
    ap.add_argument("--check", action="store_true", help="只校验不改动（默认行为）")
    ap.add_argument("--sync", action="store_true", help="按真源同步各平台")
    ap.add_argument("--target", choices=["all", "dsh", "workbuddy"], default="all")
    ap.add_argument("--workbuddy-root", default=str(DEFAULT_WB_ROOT), help="WorkBuddy 皮肤仓库根路径")
    args = ap.parse_args()
    if args.sync and args.check:
        sys.exit("--sync 与 --check 不能同时用")
    do_sync = args.sync

    brand = load_json(DESIGN / "brand.json")
    pal = load_json(DESIGN / "palette.json")
    hashes = wallpaper_hashes()
    wb_root = Path(args.workbuddy_root)

    errors, changed = [], []
    if args.target in ("all", "dsh"):
        if do_sync:
            dsh_sync(brand, pal, changed)
        else:
            dsh_check(brand, pal, errors)
    if args.target in ("all", "workbuddy"):
        if do_sync:
            wb_sync(wb_root, brand, pal, hashes, changed)
        else:
            wb_check(wb_root, brand, pal, hashes, errors)

    if do_sync:
        if changed:
            print("同步完成：")
            for c in changed:
                print("  -", c)
        else:
            print("无需同步：所有平台已与真源一致。")
        # 同步后顺带做一次校验
        errs = []
        if args.target in ("all", "dsh"):
            dsh_check(brand, pal, errs)
        if args.target in ("all", "workbuddy"):
            wb_check(wb_root, brand, pal, hashes, errs)
        if errs:
            print("同步后校验失败：", file=sys.stderr)
            for e in errs:
                print("  !", e, file=sys.stderr)
            return 1
        print("校验通过：各平台与真源一致。")
        return 0

    if errors:
        print("发现资产漂移：", file=sys.stderr)
        for e in errors:
            print("  !", e, file=sys.stderr)
        return 1
    print("校验通过：所有平台与 design/ 真源一致。")
    return 0


if __name__ == "__main__":
    sys.exit(main())
