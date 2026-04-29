# 인생네컷 로컬 POC

MacBook 웹캠 또는 iPhone 전면 카메라로 4~16컷을 자동 촬영하고 한 장의 이미지로 다운로드하는 Vite 웹앱입니다.

## 실행

```bash
cd /Users/jiankim/DEV/life4cuts/claude-version
npm install
npm run dev
```

기본 접속 주소:

```text
http://localhost:5173
```

## iPhone 카메라 권한

브라우저 카메라 API(`getUserMedia`)는 HTTPS 또는 localhost 같은 secure context에서만 안정적으로 동작합니다. iPhone에서 Mac의 LAN IP로 접속하려면 HTTPS 터널이나 신뢰된 로컬 인증서 구성이 필요할 수 있습니다.

## 현재 범위

- 4~16컷 선택
- 전면 카메라 우선
- 3초 자동 타이머
- 세로 스트립 / 그리드 결과 레이아웃
- PNG/JPG 다운로드
- 로그인, 공유, 프린트, 배포 제외


## 통합 상태

이 버전은 최종 통합 베이스입니다. Claude Code 버전의 Vite/모듈 구조를 유지하면서 OMX 버전의 핵심 로직을 이식했습니다.

- 명시적 카메라 시작 버튼
- secure context / Camera API 환경 진단
- `OverconstrainedError` 발생 시 기본 카메라 조건 폴백
- `createImageBitmap` 기반 원본 프레임 캡처
- 3/5/10초 타이머 선택
- 3:4 포토스트립, 프레임, 라벨이 있는 고해상도 합성
- 다운로드 Object URL 지연 해제

UI/UX는 추후 별도 리디자인 예정이므로 현재 화면 변경은 기능 검증에 필요한 최소 범위입니다.
