@chapter(30°에서 두 좌표 읽기)
@cue(theta = A30, referenceAngle = A30)
@board(coordinates: $(x,y)=(\cos\theta,\sin\theta)$)

반지름이 일인 원입니다. 중심을 원점으로 놓습니다. 오른쪽이 가로축의 양의 방향이고, 위쪽이 세로축의 양의 방향입니다.
삼십 도에 있는 빨간 점을 보세요. 오른쪽과 위쪽 중 어느 쪽으로 더 멀리 갔나요?
@pause(prompt: "30°에서 x와 y 중 더 큰 값을 고르세요. 슬라이더로 살짝 움직여도 좋습니다.", speak: false)

@cue(theta = A30)
@clear(board)
@board(thirty: $(\tfrac{\sqrt{3}}{2},\tfrac12)$)
가로 좌표가 더 큽니다. 가로 좌표는 약 영 점 팔칠이고, 세로 좌표는 정확히 이분의 일입니다.

@chapter(150°로 비추기)
삼십 도에 빈 원을 남겨 둡니다. 세로축을 거울로 삼아 점을 비추면, 어느 좌표의 부호가 바뀔까요?
@pause(prompt: "150°로 옮기기 전에 부호를 예측하세요. 슬라이더를 움직여 빨간 점이 빈 원과 같은 높이인지 확인하세요.", speak: false)

@cue(theta -> A150, over: 1s)
@clear(board)
@board(mirror: $(x,y)\mapsto(-x,y)$)
백오십 도에서 두 점은 같은 가로 점선 위에 있습니다. 세로 좌표는 여전히 이분의 일입니다. 가로 좌표만 음수가 됩니다.

@chapter(60°에서 대칭과 회전 구별하기)
@cue(theta = A60, referenceAngle = A60)
@clear(board)
@board(sixty: $(\tfrac12,\tfrac{\sqrt{3}}{2})$)
이번에는 육십 도에서 시작합니다. 세로축에 비춘 점과 원점을 중심으로 반 바퀴 돌린 점은 둘 다 왼쪽에 옵니다. 두 점의 높이도 같을까요?
@pause(prompt: "120°와 240° 중 어느 점이 60°와 높이가 같을까요? 두 각도에서 x와 y의 부호를 확인하세요.", speak: false)

@cue(theta -> A120, over: 1s)
@clear(board)
@board(reflected: $120^\circ:\;(-\tfrac12,+\tfrac{\sqrt3}{2})$)
백이십 도는 세로축에 비춘 점입니다. 가로 좌표는 마이너스 이분의 일이고 세로 좌표는 양수입니다.
@cue(theta -> A240, over: 1s)
@clear(board)
@board(rotated: $240^\circ:\;(-\tfrac12,-\tfrac{\sqrt3}{2})$)
이백사십 도는 반 바퀴 돌린 점입니다. 백이십 도와 가로 좌표는 같고 세로 좌표는 반대입니다. 세로축 대칭은 가로 좌표에만 마이너스를 붙이고, 반 바퀴 회전은 두 좌표 모두에 마이너스를 붙입니다.
