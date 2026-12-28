/* 영어 문장 바르게 늘어놓기 — 6영02-02 */
'use strict';
// '> ' 줄이 지문, 그 아래가 문항: 문제 | 정답 | 오답 | 오답 | 오답 | 까닭
courseQuiz({ pool: CK.reading(`
> 🏊‍♂️
'그는 수영할 수 있다.'를 바르게 쓴 것은? | He can swim. | He swim can. | Can swim he. | Swim he can. | 누가, can, 하는 일의 순서로 씁니다.
> 🍕
'나는 피자를 좋아한다.'를 바르게 쓴 것은? | I like pizza. | I pizza like. | Pizza like I. | Like I pizza. | 영어는 '누가, 한다, 무엇을'의 순서로 씁니다.
> 🐶
'나는 강아지 한 마리가 있다.'를 바르게 쓴 것은? | I have a dog. | I a dog have. | Have I dog a. | A dog have I. | 영어는 '누가, 한다, 무엇을'의 순서로 씁니다.
> 📖
'그녀는 책을 읽고 있다.'를 바르게 쓴 것은? | She is reading a book. | She reading is a book. | She a book is reading. | Is a book reading she. | is reading은 붙여서 '읽고 있다'라는 뜻입니다.
> ⚽
'우리는 축구를 한다.'를 바르게 쓴 것은? | We play soccer. | We soccer play. | Play soccer we. | Soccer we play. | 영어는 '누가, 한다, 무엇을'의 순서로 씁니다.
> 🚌
'나는 버스로 학교에 간다.'를 바르게 쓴 것은? | I go to school by bus. | I to school go by bus. | I by bus school go to. | Go I school to by bus. | go to school 다음에 by bus를 씁니다.
> 🌧️
'비가 오고 있다.'를 바르게 쓴 것은? | It is raining. | Is raining it. | It raining is. | Raining it is. | 날씨를 말할 때는 It을 앞에 씁니다.
> 🐱📦
'고양이가 상자 안에 있다.'를 바르게 쓴 것은? | The cat is in the box. | The cat in is the box. | In the cat is the box. | The cat is the box in. | in은 the box 앞에 씁니다.
> 🍎
'이것은 빨간 사과다.'를 바르게 쓴 것은? | This is a red apple. | This is a apple red. | This a red is apple. | Is this red a apple. | 색깔을 나타내는 말은 apple 앞에 씁니다.
> 👩‍🍳
'엄마는 요리사이다.'를 바르게 쓴 것은? | My mom is a cook. | My mom a cook is. | Mom my is a cook. | A is cook my mom. | is는 '누구' 바로 뒤에 씁니다.
> 🎹
'너는 피아노를 칠 수 있니?'를 바르게 쓴 것은? | Can you play the piano? | You play can the piano? | Can play you the piano? | Play you can the piano? | 물을 때는 Can을 맨 앞에 씁니다.
> 🕖
'지금 몇 시니?'를 바르게 쓴 것은? | What time is it? | What is time it? | Time what is it? | It is time what? | What time을 맨 앞에 씁니다.
> 🎒
'내 가방은 어디에 있니?'를 바르게 쓴 것은? | Where is my bag? | Where my bag is? | My bag where is? | Is where my bag? | Where 다음에 is를 씁니다.
> 🥦
'나는 채소를 좋아하지 않는다.'를 바르게 쓴 것은? | I don't like vegetables. | I like don't vegetables. | Don't I like vegetables. | I vegetables don't like. | don't는 like 앞에 씁니다.
> 🎬
'우리 영화 보자.'를 바르게 쓴 것은? | Let's watch a movie. | Watch let's a movie. | Let's a movie watch. | A movie let's watch. | Let's를 맨 앞에 씁니다.
> 🏫
'우리 학교는 크다.'를 바르게 쓴 것은? | Our school is big. | School our is big. | Our school big is. | Big our is school. | '우리 학교'는 our school입니다.
> 🚲
'그는 자전거를 타고 있다.'를 바르게 쓴 것은? | He is riding a bike. | He riding a bike is. | He a bike is riding. | Riding is he a bike. | is riding은 '타고 있다'라는 뜻입니다.
> 🎂
'네 생일은 언제니?'를 바르게 쓴 것은? | When is your birthday? | When your birthday is? | Your birthday when is? | Is when your birthday? | When 다음에 is를 씁니다.
> 🧊🥛
'나는 우유를 마시고 싶다.'를 바르게 쓴 것은? | I want to drink milk. | I want drink to milk. | I to drink want milk. | I drink to want milk. | want to 다음에 하고 싶은 일을 씁니다.
> 🏖️
'나는 바다에 갈 것이다.'를 바르게 쓴 것은? | I will go to the beach. | I go will to the beach. | I will to the beach go. | Go I will the beach to. | will은 go 앞에 씁니다.
> 🐘🐭
'코끼리는 쥐보다 크다.'를 바르게 쓴 것은? | The elephant is bigger than the mouse. | The mouse is bigger than the elephant. | The elephant bigger is than the mouse. | The elephant is than bigger the mouse. | bigger than 뒤에 견주는 대상을 씁니다.
> 📚🪑
'책이 의자 위에 있다.'를 바르게 쓴 것은? | The book is on the chair. | The chair is on the book. | The book on the chair is. | On is the book the chair. | on the chair는 '의자 위에'입니다.
> ❄️⛄
'우리는 눈사람을 만들었다.'를 바르게 쓴 것은? | We made a snowman. | We a snowman made. | Made we a snowman. | A snowman made we. | 영어는 '누가, 한다, 무엇을'의 순서로 씁니다.
> 🍞
'빵 좀 먹을래?'를 바르게 쓴 것은? | Do you want some bread? | You do want bread some? | Do want you some bread? | Want do you some bread? | 물을 때는 Do를 맨 앞에 씁니다.
> 🧹
'나는 내 방을 청소했다.'를 바르게 쓴 것은? | I cleaned my room. | I my room cleaned. | Cleaned I my room. | I cleaned room my. | 영어는 '누가, 한다, 무엇을'의 순서로 씁니다.
> 👧
'그녀는 긴 머리를 가졌다.'를 바르게 쓴 것은? | She has long hair. | She has hair long. | She long hair has. | Has she hair long. | long은 hair 앞에 씁니다.
> ✏️
'네 연필을 써도 되니?'를 바르게 쓴 것은? | May I use your pencil? | I may your pencil use? | May use I your pencil? | Use I may your pencil? | 허락을 구할 때는 May I를 맨 앞에 씁니다.
> 🚶
'너는 학교에 어떻게 가니?'를 바르게 쓴 것은? | How do you go to school? | How you do go to school? | Do how you go to school? | You go how to school do? | How 다음에 do you를 씁니다.
> 🦁
'저것은 사자다.'를 바르게 쓴 것은? | That is a lion. | That a lion is. | Is a that lion. | A lion that is. | '저것은'은 That is로 씁니다.
> 🏃
'복도에서 뛰지 마라.'를 바르게 쓴 것은? | Don't run in the hallway. | Run don't in the hallway. | Don't in the hallway run. | In don't run the hallway. | 하지 말라고 할 때는 Don't를 맨 앞에 씁니다.
> 👨‍👩‍👧
'나는 가족과 함께 산다.'를 바르게 쓴 것은? | I live with my family. | I with my family live. | I live my family with. | Live I with my family. | with는 my family 앞에 씁니다.
> 🎁
'나는 선물을 받아 기쁘다.'에서 '나는 기쁘다.'를 바르게 쓴 것은? | I am happy. | I happy am. | Am I happy. | Am happy I. | am은 I 바로 뒤에 씁니다.
`) });
