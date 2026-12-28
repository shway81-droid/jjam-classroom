/* 영어 빠진 글자 — 4영02-03 */
'use strict';
// '> ' 줄이 지문, 그 아래가 문항: 문제 | 정답 | 오답 | 오답 | 오답 | 까닭
courseQuiz({ pool: CK.reading(`
> 🐱 _ at
빠진 글자는? | c | b | h | r | 고양이는 cat입니다.
> 🐶 _ og
빠진 글자는? | d | b | f | l | 강아지는 dog입니다.
> 🐷 _ ig
빠진 글자는? | p | b | d | w | 돼지는 pig입니다.
> 🐟 _ ish
빠진 글자는? | f | d | w | p | 물고기는 fish입니다.
> 🐻 _ ear
빠진 글자는? | b | d | h | t | 곰은 bear입니다.
> 🦁 _ ion
빠진 글자는? | l | r | n | m | 사자는 lion입니다.
> 🐵 _ onkey
빠진 글자는? | m | n | d | w | 원숭이는 monkey입니다.
> 📕 _ ook
빠진 글자는? | b | c | l | d | 책은 book입니다.
> 🎂 _ ake
빠진 글자는? | c | m | t | l | 케이크는 cake입니다.
> 🥛 _ ilk
빠진 글자는? | m | n | s | b | 우유는 milk입니다.
> 🍚 _ ice
빠진 글자는? | r | l | n | d | 밥은 rice입니다.
> 🌙 _ oon
빠진 글자는? | m | n | s | b | 달은 moon입니다.
> ⭐ _ tar
빠진 글자는? | s | c | z | d | 별은 star입니다.
> 🐱 c _ t
빠진 글자는? | a | o | u | i | 고양이는 cat입니다.
> 🐶 d _ g
빠진 글자는? | o | a | i | u | 강아지는 dog입니다.
> 🐷 p _ g
빠진 글자는? | i | a | e | u | 돼지는 pig입니다.
> 🖊️ p _ n
빠진 글자는? | e | a | i | u | 펜은 pen입니다.
> ☀️ s _ n
빠진 글자는? | u | o | a | i | 해는 sun입니다.
> 🚌 b _ s
빠진 글자는? | u | a | e | o | 버스는 bus입니다.
> 🛏️ b _ d
빠진 글자는? | e | a | i | u | 침대는 bed입니다.
> 📦 b _ x
빠진 글자는? | o | a | e | u | 상자는 box입니다.
> 🦊 f _ x
빠진 글자는? | o | a | i | u | 여우는 fox입니다.
> 🗺️ m _ p
빠진 글자는? | a | o | i | e | 지도는 map입니다.
> 🐔 h _ n
빠진 글자는? | e | a | i | u | 암탉은 hen입니다.
> 🥚 eg _
빠진 글자는? | g | k | d | t | 달걀은 egg입니다.
> 🐻 bea _
빠진 글자는? | r | l | n | t | 곰은 bear입니다.
> 🌳 tre _
빠진 글자는? | e | a | i | y | 나무는 tree입니다.
> 🐟 fi _ h
빠진 글자는? | s | c | t | g | 물고기는 fish입니다.
> 🍎 app _ e
빠진 글자는? | l | r | n | t | 사과는 apple입니다.
> 🏠 hou _ e
빠진 글자는? | s | c | z | r | 집은 house입니다.
> 📕 book
첫소리가 같은 낱말은? | ball | cook | look | dog | book과 ball은 모두 b로 시작합니다.
> 🐱 cat
첫소리가 같은 낱말은? | cup | hat | bat | sun | cat과 cup은 모두 c로 시작합니다.
> ☀️ sun
첫소리가 같은 낱말은? | six | run | fun | map | sun과 six는 모두 s로 시작합니다.
> 🐷 pig
첫소리가 같은 낱말은? | pen | big | wig | hat | pig와 pen은 모두 p로 시작합니다.
> 🌙 moon
첫소리가 같은 낱말은? | milk | noon | soon | fish | moon과 milk는 모두 m으로 시작합니다.
> 🐟 fish
첫소리가 같은 낱말은? | five | dish | wish | pig | fish와 five는 모두 f로 시작합니다.
> 🐶 dog
첫소리가 같은 낱말은? | desk | frog | log | box | dog와 desk는 모두 d로 시작합니다.
> 🐱 cat
끝소리가 같은 낱말은? | hat | cap | can | cup | cat과 hat은 모두 t로 끝납니다.
> 🖊️ pen
끝소리가 같은 낱말은? | ten | pet | pig | peg | pen과 ten은 모두 n으로 끝납니다.
> 🛏️ bed
끝소리가 같은 낱말은? | red | bell | bag | box | bed와 red는 모두 d로 끝납니다.
`) });
