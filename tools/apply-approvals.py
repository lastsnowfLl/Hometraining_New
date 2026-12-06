#!/usr/bin/env python3
"""ChatGPT 최종 승인 JSON을 manifest.json 에 반영한다 (R15, HT-033/HT-034).

사용법:
  python3 tools/apply-approvals.py 승인.json --expect id1,id2,...          # 검사만(쓰기 없음)
  python3 tools/apply-approvals.py 승인.json --expect id1,id2,... --apply  # 모두 통과할 때만 반영

승인 JSON: [{"id": "...", "approved_sha256": "<64자리 소문자 16진수>"}, ...]
  (객체 하나에 "approvals": [...] 로 감싸도 된다. review/final_review/remake_requested 를 적었다면
   'approved'/'approved'/false 여야 한다.)

규칙 (하나라도 어긋나면 아무것도 쓰지 않고 exit 1 — 일부만 반영하지 않는다):
  - --expect 로 준 id 목록과 승인 JSON 의 id 목록이 정확히 같아야 한다(빠진 것·남는 것·중복 불가).
  - manifest 에 있는 id, 파일이 실제로 있음.
  - approved_sha256 형식 = 64자리 소문자 16진수.
  - 실제 파일 해시 == manifest sha256 == approved_sha256.
반영 내용: review 'approved', final_review 'approved', remake_requested false, approved_sha256,
  approval{source, applied}. 이미지 파일은 건드리지 않는다. 해시를 Claude 가 만들어 넣지 않는다.
경로: HT_ROOT 환경 변수로 저장소 위치를 바꿀 수 있다(테스트용).
"""
import datetime, hashlib, json, os, re, sys

ROOT = os.environ.get('HT_ROOT') or os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
MAN = os.path.join(ROOT, 'assets/exercises/manifest.json')
HEX64 = re.compile(r'^[0-9a-f]{64}$')


def sha(path):
    return hashlib.sha256(open(path, 'rb').read()).hexdigest()


def main(argv):
    args = [a for a in argv if not a.startswith('--')]
    if not args or '--expect' not in argv:
        sys.exit(__doc__)
    src = args[0]
    exp_raw = argv[argv.index('--expect') + 1]
    expect = [s.strip() for s in exp_raw.split(',') if s.strip()]
    apply = '--apply' in argv

    data = json.load(open(src, encoding='utf-8'))
    if isinstance(data, dict):
        data = data.get('approvals', [])
    items = json.load(open(MAN, encoding='utf-8'))
    by = {x['id']: x for x in items}
    probs = []

    ids = [a.get('id') for a in data if isinstance(a, dict)]
    if len(ids) != len(data):
        probs.append('승인 JSON 에 객체가 아닌 항목이 있음')
    dup = sorted({i for i in ids if ids.count(i) > 1})
    if dup:
        probs.append(f'중복 id: {", ".join(map(str, dup))}')
    if sorted(set(ids)) != sorted(set(expect)):
        miss = sorted(set(expect) - set(ids))
        extra = sorted(set(ids) - set(expect))
        probs.append(f'승인 목록 불일치 — 빠짐: {miss or "없음"} / 목록 밖: {extra or "없음"}')

    for a in data:
        if not isinstance(a, dict):
            continue
        i, ap = a.get('id'), a.get('approved_sha256')
        why = []
        for k, want in (('review', 'approved'), ('final_review', 'approved'), ('remake_requested', False)):
            if k in a and a[k] != want:
                why.append(f'승인 JSON {k}={a[k]!r} (기대 {want!r})')
        if i not in by:
            probs.append(f'{i}: manifest 에 없는 id')
            continue
        m = by[i]
        f = os.path.join(ROOT, m['path'])
        cur = sha(f) if os.path.isfile(f) else None
        if not (isinstance(ap, str) and HEX64.match(ap)):
            why.append('approved_sha256 형식 오류(64자리 소문자 16진수 아님)')
        if cur is None:
            why.append('파일 없음')
        else:
            if m.get('sha256') != cur:
                why.append(f"manifest sha256 ≠ 파일 해시 ({str(m.get('sha256'))[:12]} / {cur[:12]})")
            if ap != cur:
                why.append(f'approved_sha256 ≠ 파일 해시 ({str(ap)[:12]} / {cur[:12]})')
        if why:
            probs.append(f'{i}: ' + ' / '.join(why))
        else:
            print(f'확인 {i} — 파일 = manifest sha256 = approved_sha256 = {cur}')

    if probs:
        for p in probs:
            print('거부 ' + p)
        print(f'승인 반영: 거부 {len(probs)}건 — manifest 변경 없음')
        return 1
    if not apply:
        print(f'승인 반영 검사: {len(data)}건 모두 통과 (쓰기 없음, --apply 로 반영)')
        return 0
    when = datetime.datetime.now(datetime.timezone.utc).astimezone().isoformat(timespec='seconds')
    for a in data:
        m = by[a['id']]
        m['review'] = 'approved'
        m['final_review'] = 'approved'
        m['remake_requested'] = False
        m['approved_sha256'] = a['approved_sha256']
        m.pop('approval_reset', None)
        m['approval'] = {'source': os.path.basename(src), 'by': 'chatgpt', 'applied': when,
                         **({'note': a['note']} if a.get('note') else {})}
    json.dump(items, open(MAN, 'w', encoding='utf-8'), ensure_ascii=False, indent=2)
    open(MAN, 'a', encoding='utf-8').write('\n')
    print(f'승인 반영: {len(data)}건 — {", ".join(a["id"] for a in data)}')
    return 0


if __name__ == '__main__':
    sys.exit(main(sys.argv[1:]))
