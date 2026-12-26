# 지도와 지형


추천 경로는 종로 1,348.87m, 남산 1,069.81m, 한강 2,066.53m입니다. 표고를 제외한 지역 평면 거리입니다. 서울 전역을 합친 지도가 아니며 실제 통행, 방문 시간과 지하철 노선을 안내하지 않습니다. 건물 높이와 외관, 조경, 분수와 교통은 단순화한 연출입니다. 일부 가림, 겹침과 길의 틈이 발생할 수 있습니다. 분수는 고정된 색상의 곡선으로 표현했습니다.

루트 폴더는 종로, nam은 남산, han은 한강입니다. city.json은 ODbL 1.0 파생 데이터입니다. 지점 좌표는 동쪽 x, 남쪽 z 미터로, 경도는 geo[0] + x / geo[2], 위도는 geo[1] + z / geo[3]입니다. buildings의 마지막 값은 0 원본 높이, 1 층수 환산, 2 추정치입니다. 일부 윤곽은 자체 제작 모형으로 교체했습니다. terrain.json은 원점 (-240, -500)부터 간격 20m인 격자입니다. 종로와 남산은 평활화한 SRTM으로 만들고 한강은 수면과 산책로를 하나의 평면으로 맞추기 위해 6m로 고정했습니다. 실제 고도 자료로 쓰지 마세요.

재생성용 Python 코드는 gis, nam, han에 각각 있습니다. numpy, shapely 2, networkx가 필요합니다. 아래 지도 원본을 해당 폴더에 osm으로, 압축된 표고 타일을 srtm으로 두고 각 폴더에서 python3 data.py를 실행합니다. 지도 원본은 바뀔 수 있어 재현에는 번들에 포함된 JSON을 권장합니다.

- 종로 https://api.openstreetmap.org/api/0.6/map?bbox=126.974,37.574,126.989,37.585
- 남산 https://api.openstreetmap.org/api/0.6/map?bbox=126.976,37.548,126.991,37.559
- 한강 https://api.openstreetmap.org/api/0.6/map?bbox=126.985,37.505,127.002,37.516
- 표고 https://s3.amazonaws.com/elevation-tiles-prod/skadi/N37/N37E126.hgt.gz

지도 © OpenStreetMap contributors. https://www.openstreetmap.org/copyright
파생 지도 데이터 라이선스 https://opendatacommons.org/licenses/odbl/1-0/
Mapzen Terrain Tiles was accessed on 2026-12-27 KST from https://registry.opendata.aws/terrain-tiles/ . SRTM data courtesy of the U.S. Geological Survey.
Three.js MIT 고지는 THREE-LICENSE.txt 및 실행 파일에 포함되어 있습니다.
