/* 대문자와 문장 부호 — 6영02-03 */
'use strict';
// 한 줄에 하나: 문제 | 정답 | 오답 | 오답 | 오답 | 까닭
courseQuiz({ pool: CK.rows(`
바르게 쓴 문장은? | I like apples. | i like apples. | I like Apples | i like apples | 나를 뜻하는 I는 늘 대문자로 쓰고, 문장 끝에는 마침표를 찍습니다.
바르게 쓴 문장은? | My name is Mina. | my name is Mina. | My name is mina. | My Name is mina. | 문장의 첫 글자와 사람 이름의 첫 글자는 대문자로 씁니다.
바르게 쓴 문장은? | How are you? | How are you. | how are you? | How are You | 묻는 문장 끝에는 물음표를 씁니다.
바르게 쓴 문장은? | She lives in Seoul. | She lives in seoul. | she lives in Seoul. | She Lives in Seoul. | 도시 이름의 첫 글자는 대문자로 씁니다.
바르게 쓴 문장은? | Today is Monday. | Today is monday. | today is Monday. | Today is monday | 요일 이름의 첫 글자는 대문자로 씁니다.
바르게 쓴 문장은? | My birthday is in May. | My birthday is in may. | my birthday is in May. | my birthday is in may. | 달 이름의 첫 글자는 대문자로 씁니다.
바르게 쓴 문장은? | What time is it? | What time is it. | what time is it? | what time is it. | 시각을 묻는 문장이므로 물음표를 씁니다.
바르게 쓴 문장은? | Tom and I are friends. | Tom and i are friends. | tom and I are friends. | tom and i are friends. | 사람 이름과 I는 문장 가운데에서도 대문자로 씁니다.
바르게 쓴 문장은? | We speak Korean. | We speak korean. | we speak Korean. | we speak korean. | 나라 말 이름의 첫 글자는 대문자로 씁니다.
바르게 쓴 문장은? | I'm from Canada. | I'm from canada. | i'm from Canada. | Im from Canada. | 나라 이름은 대문자로 시작하고, I am을 줄이면 I'm입니다.
바르게 쓴 문장은? | It's a dog. | Its a dog. | it's a dog. | Its' a dog. | It is를 줄여 쓰면 It's입니다.
바르게 쓴 문장은? | I don't like it. | I dont like it. | i don't like it. | I do'nt like it. | do not을 줄여 쓰면 don't입니다.
바르게 쓴 문장은? | Where is my bag? | Where is my bag. | where is my bag? | Where is my Bag. | Where로 묻는 문장 끝에는 물음표를 씁니다.
바르게 쓴 문장은? | Can you swim? | Can you swim. | can you swim? | can you swim | Can으로 시작해 묻는 문장 끝에는 물음표를 씁니다.
바르게 쓴 문장은? | We go to school on Friday. | We go to school on friday. | we go to school on Friday. | we go to school on friday. | 요일 이름의 첫 글자는 대문자로 씁니다.
바르게 쓴 문장은? | Mr. Kim is a teacher. | Mr. kim is a teacher. | mr. Kim is a teacher. | mr. kim is a teacher. | Mr.와 사람의 성은 모두 대문자로 시작합니다.
문장의 첫 글자는 어떻게 쓸까요? | 대문자로 쓴다 | 소문자로 쓴다 | 쓰지 않는다 | 숫자로 쓴다 | 영어 문장은 늘 대문자로 시작합니다.
묻는 문장의 끝에 쓰는 문장 부호는? | ? | . | ! | , | 묻는 문장 끝에는 물음표를 씁니다.
놀람이나 기쁨을 나타내는 문장의 끝에 쓰는 문장 부호는? | ! | ? | , | ' | 강한 느낌을 나타낼 때는 느낌표를 씁니다.
"I like dogs"의 끝에 알맞은 문장 부호는? | . | ? | , | ' | 사실이나 생각을 말하는 문장 끝에는 마침표를 찍습니다.
"Do you like dogs"의 끝에 알맞은 문장 부호는? | ? | . | , | ' | Do로 시작해 묻는 문장이므로 물음표를 씁니다.
"What a beautiful day"의 끝에 알맞은 문장 부호는? | ! | ? | , | ' | '정말 아름다운 날이구나!'라는 느낌을 나타냅니다.
"Yes □ I do."의 □에 알맞은 문장 부호는? | , | ? | ' | " | Yes나 No 뒤에는 쉼표를 찍고 이어 씁니다.
"I like apples □ bananas and grapes."의 □에 알맞은 문장 부호는? | , | . | ? | ! | 여러 가지를 늘어놓을 때는 쉼표를 씁니다.
늘 대문자로 써야 하는 낱말은? | I | you | he | we | 나를 뜻하는 I는 문장 어디에서나 대문자로 씁니다.
문장 가운데에서도 대문자로 시작하는 낱말은? | Sunday | summer | school | sister | 요일 이름은 늘 대문자로 시작합니다.
문장 가운데에서도 대문자로 시작하는 낱말은? (달 이름) | March | month | morning | music | 달 이름은 늘 대문자로 시작합니다.
문장 가운데에서도 대문자로 시작하는 낱말은? (나라 이름) | Korea | kitchen | king | kite | 나라 이름은 늘 대문자로 시작합니다.
문장 가운데에서 대문자로 시작하지 않아도 되는 낱말은? | apple | Busan | Friday | Jenny | 물건 이름은 문장 가운데에서 소문자로 씁니다.
"my dog is cute."에서 고쳐야 할 것은? | my를 My로 | dog를 Dog로 | cute를 Cute로 | 마침표를 물음표로 | 문장의 첫 글자는 대문자로 씁니다.
"I live in busan."에서 고쳐야 할 것은? | busan을 Busan으로 | live를 Live로 | in을 In으로 | 마침표를 물음표로 | 도시 이름의 첫 글자는 대문자로 씁니다.
"Who is she."에서 고쳐야 할 것은? | 마침표를 물음표로 | Who를 who로 | she를 She로 | is를 Is로 | Who로 묻는 문장이므로 물음표를 씁니다.
"She and i are sisters."에서 고쳐야 할 것은? | i를 I로 | She를 she로 | are를 Are로 | 마침표를 물음표로 | 나를 뜻하는 I는 늘 대문자로 씁니다.
"It is july."에서 고쳐야 할 것은? | july를 July로 | is를 Is로 | It을 it으로 | 마침표를 물음표로 | 달 이름의 첫 글자는 대문자로 씁니다.
"I am"을 바르게 줄여 쓴 것은? | I'm | Im | I,m | Im' | 줄인 자리에 작은 쉼표 모양의 부호(')를 씁니다.
"is not"을 바르게 줄여 쓴 것은? | isn't | isnt | is'nt | isnt' | o가 빠진 자리에 부호(')를 씁니다.
"You are"를 바르게 줄여 쓴 것은? | You're | Youre | Your'e | You,re | a가 빠진 자리에 부호(')를 씁니다.
`) });
