/* 그림 보고 영어로 — 4영02-04 */
'use strict';
// '> ' 줄이 지문, 그 아래가 문항: 문제 | 정답 | 오답 | 오답 | 오답 | 까닭
courseQuiz({ pool: CK.reading(`
> 🏃
그림에 알맞은 낱말은? | run | sleep | sit | eat | 달리다는 run입니다.
> 🏊
그림에 알맞은 낱말은? | swim | sing | walk | read | 수영하다는 swim입니다.
> 💃
그림에 알맞은 낱말은? | dance | cook | sleep | read | 춤추다는 dance입니다.
> 🎤
이것으로 하는 일은? | sing | swim | cook | jump | 마이크로 노래를 부릅니다. 노래하다는 sing입니다.
> 😴
그림에 알맞은 낱말은? | sleep | run | dance | jump | 잠자다는 sleep입니다.
> 🚶
그림에 알맞은 낱말은? | walk | swim | sing | cook | 걷다는 walk입니다.
> 😀
그림에 알맞은 낱말은? | happy | sad | angry | tired | 행복한 얼굴은 happy입니다.
> 😢
그림에 알맞은 낱말은? | sad | happy | hungry | tall | 슬픈 얼굴은 sad입니다.
> 😡
그림에 알맞은 낱말은? | angry | happy | sleepy | small | 화난 얼굴은 angry입니다.
> ☀️
그림에 알맞은 낱말은? | sunny | rainy | snowy | cloudy | 해가 쨍쨍한 날씨는 sunny입니다.
> 🌧️
그림에 알맞은 낱말은? | rainy | sunny | snowy | windy | 비가 오는 날씨는 rainy입니다.
> ⛄
이런 날의 날씨는? | snowy | sunny | hot | rainy | 눈이 오는 날씨는 snowy입니다.
> ☁️
그림에 알맞은 낱말은? | cloudy | sunny | snowy | hot | 구름이 낀 날씨는 cloudy입니다.
> 🐘
그림에 알맞은 낱말은? | big | small | short | thin | 코끼리는 몸집이 큰 동물입니다. 큰은 big입니다.
> 🐜
그림에 알맞은 낱말은? | small | big | tall | heavy | 개미는 몸집이 작습니다. 작은은 small입니다.
> 🚗
그림에 알맞은 낱말은? | car | ship | bike | train | 자동차는 car입니다.
> 🚲
그림에 알맞은 낱말은? | bike | bus | car | plane | 자전거는 bike입니다.
> ✈️
그림에 알맞은 낱말은? | airplane | train | ship | bus | 비행기는 airplane입니다.
> 🚆
그림에 알맞은 낱말은? | train | taxi | bike | ship | 기차는 train입니다.
> ⚽
그림에 알맞은 낱말은? | ball | bat | box | bag | 공은 ball입니다.
> ☂️
그림에 알맞은 낱말은? | umbrella | hat | shoes | glasses | 우산은 umbrella입니다.
> 👟
그림에 알맞은 낱말은? | shoes | gloves | pants | cap | 신발은 shoes입니다.
> 🧦
그림에 알맞은 낱말은? | socks | shoes | gloves | hat | 양말은 socks입니다.
> 👀
그림에 알맞은 낱말은? | eyes | ears | hands | feet | 눈은 eyes입니다.
> 👂
그림에 알맞은 낱말은? | ear | eye | nose | mouth | 귀는 ear입니다.
> 👃
그림에 알맞은 낱말은? | nose | ear | hand | foot | 코는 nose입니다.
> ✋
그림에 알맞은 낱말은? | hand | foot | head | knee | 손은 hand입니다.
> 🍎🍎🍎
사과는 몇 개일까요? | three | two | four | five | 사과가 세 개입니다. 셋은 three입니다.
> 🐥🐥🐥🐥🐥
병아리는 몇 마리일까요? | five | four | six | three | 다섯은 five입니다.
> ⭐⭐⭐⭐
별은 몇 개일까요? | four | three | five | seven | 넷은 four입니다.
> 🐶🐶
그림에 알맞은 말은? | two dogs | one dog | two cats | three dogs | 강아지가 두 마리이므로 two dogs입니다.
> 🐱🐱🐱
그림에 알맞은 말은? | three cats | two cats | three dogs | one cat | 고양이가 세 마리이므로 three cats입니다.
> 🍎
그림에 알맞은 말은? | a red apple | a yellow banana | a green apple | a blue ball | 빨간 사과는 a red apple입니다.
> 🍌
그림에 알맞은 말은? | a yellow banana | a red apple | a black cat | a blue bag | 노란 바나나는 a yellow banana입니다.
> 📘
그림에 알맞은 말은? | a blue book | a red book | a blue ball | a green bag | 파란 책은 a blue book입니다.
> 🐸
그림에 알맞은 말은? | a green frog | a red frog | a green fish | a white dog | 초록 개구리는 a green frog입니다.
> 🏊
그림을 보고 할 수 있는 말은? | I can swim. | I can sing. | I can cook. | I can fly. | '나는 수영할 수 있어요.'는 I can swim.입니다.
> 🌧️
그림을 보고 할 수 있는 말은? | It is raining. | It is sunny. | It is snowing. | It is hot. | '비가 와요.'는 It is raining.입니다.
> 🍕
그림을 보고 할 수 있는 말은? | I like pizza. | I like milk. | I like apples. | I like fish. | '나는 피자를 좋아해요.'는 I like pizza.입니다.
> 😢
그림을 보고 할 수 있는 말은? | I am sad. | I am happy. | I am angry. | I am tall. | '나는 슬퍼요.'는 I am sad.입니다.
`) });
