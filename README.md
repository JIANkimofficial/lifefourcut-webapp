# 인생네컷 로컬 POC

MacBook 웹캠 또는 iPhone 전면 카메라로 4~16컷을 자동 촬영하고 한 장의 이미지로 다운로드하는 Vite 웹앱입니다.

## 실행

```bash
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
