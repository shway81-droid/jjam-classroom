/* 상황에 맞는 영어 문장 — 6영02-04, 6영02-05, 6영02-06 함께 */
'use strict';
// 한 줄에 하나: 문제 | 정답 | 오답 | 오답 | 오답 | 까닭
courseQuiz({ pool: CK.rows(`
삼촌의 직업이 요리사라고 소개할 때는? | My uncle is a cook. | My uncle is cooking. | My uncle is tall. | My uncle likes books. | 직업은 is a 뒤에 직업을 넣어 말합니다.
친구의 머리가 길다고 묘사할 때는? | She has long hair. | She has short hair. | She has big eyes. | She likes her hair. | long hair는 '긴 머리'입니다.
안경을 쓴 형을 묘사할 때는? | He wears glasses. | He wears a hat. | He has a book. | He is a doctor. | glasses는 '안경'입니다.
새로 온 친구가 캐나다에서 왔다고 소개할 때는? | She is from Canada. | She is going to Canada. | She likes Canada. | She has a map. | be from은 '~ 출신이다'라는 뜻입니다.
내 친구가 친절하다고 소개할 때는? | My friend is kind. | My friend is tall. | My friend is busy. | My friend is tired. | kind는 '친절한'이라는 뜻입니다.
우리 할머니의 생김새를 물을 때는? | What does she look like? | What does she like? | Where does she live? | What time does she sleep? | look like는 '~처럼 생기다'라는 뜻입니다.
형이 나보다 키가 크다고 말할 때는? | He is taller than me. | He is shorter than me. | He is younger than me. | He is like me. | taller than은 '~보다 키가 더 큰'이라는 뜻입니다.
상대방의 직업을 물을 때는? | What do you do? | How do you do it? | What do you want? | What day is it? | What do you do?는 직업을 묻는 말입니다.
우리 형이 6학년이라고 말할 때는? | He is in the sixth grade. | He is six years old. | He has six books. | He is at six. | 학년은 in the ... grade로 말합니다.
고양이가 의자 아래에 있다고 말할 때는? | The cat is under the chair. | The cat is on the chair. | The cat is next to the chair. | The cat is in the box. | under는 '아래에'라는 뜻입니다.
책이 책상 위에 있다고 말할 때는? | The book is on the desk. | The book is under the desk. | The book is in the desk. | The book is behind the desk. | on은 '위에'라는 뜻입니다.
공이 상자 안에 있다고 말할 때는? | The ball is in the box. | The ball is on the box. | The ball is under the box. | The ball is behind the box. | in은 '안에'라는 뜻입니다.
은행이 학교 옆에 있다고 말할 때는? | The bank is next to the school. | The bank is in the school. | The bank is on the school. | The school is a bank. | next to는 '옆에'라는 뜻입니다.
도서관이 어디 있는지 물을 때는? | Where is the library? | What is the library? | When is the library open? | Who is in the library? | Where는 '어디'라는 뜻입니다.
길을 알려 주며 곧장 가라고 할 때는? | Go straight. | Turn left. | Turn right. | Stop here. | go straight는 '곧장 가다'라는 뜻입니다.
모퉁이에서 왼쪽으로 돌라고 할 때는? | Turn left at the corner. | Turn right at the corner. | Go straight. | Cross the street. | left는 '왼쪽'입니다.
오른쪽으로 돌라고 할 때는? | Turn right. | Turn left. | Turn on the light. | Go straight. | right는 '오른쪽'입니다.
요리 순서를 말하며 '먼저 손을 씻으세요.'라고 할 때는? | First, wash your hands. | Then, wash your hands. | Last, wash the dishes. | First, cut the bread. | first는 '먼저'라는 뜻입니다.
'그다음에 우유를 넣으세요.'라고 할 때는? | Then, put in the milk. | First, drink the milk. | Then, buy some milk. | Don't put in the milk. | then은 '그다음에'라는 뜻입니다.
학교에 어떻게 가는지 물을 때는? | How do you go to school? | When do you go to school? | Why do you go to school? | Where is your school? | How는 '어떻게'라는 뜻입니다.
버스를 타고 간다고 말할 때는? | I go by bus. | I see a bus. | I wait for you. | I go on foot. | by bus는 '버스로'라는 뜻입니다.
걸어서 학교에 간다고 말할 때는? | I walk to school. | I ride to school. | I run at school. | I go by subway. | walk to는 '~에 걸어가다'라는 뜻입니다.
시합에서 이겨 신이 났을 때는? | I'm excited. | I'm bored. | I'm worried. | I'm tired. | excited는 '신이 난'이라는 뜻입니다.
내일 발표가 있어 걱정될 때는? | I'm worried. | I'm hungry. | I'm bored. | I'm full. | worried는 '걱정하는'이라는 뜻입니다.
머리가 아프다고 말할 때는? | I have a headache. | I have a cold hand. | I have a hat. | I like my head. | headache는 '두통'입니다.
친구가 아파 보일 때 물을 말은? | What's wrong? | What's your name? | What's this? | What time is it? | '무슨 일이에요? 어디 아파요?'라는 뜻입니다.
여름을 가장 좋아한다고 말할 때는? | My favorite season is summer. | My favorite color is blue. | I went there in summer. | Summer is after spring. | favorite은 '가장 좋아하는'이라는 뜻입니다.
내 생각에 그 책이 재미있다고 말할 때는? | I think it is interesting. | I think it is boring. | I want to buy it. | It is on the desk. | I think는 '내 생각에는'이라는 뜻입니다.
친구의 의견에 찬성할 때는? | I agree. | I don't think so. | I don't know. | I'm sorry. | agree는 '동의하다'라는 뜻입니다.
어제 박물관에 갔다고 말할 때는? | I went to the museum yesterday. | I will go to the museum tomorrow. | I want to go to the museum. | I go to the museum every day. | went는 go의 지난 일을 나타내는 말입니다.
지난 주말에 한 일을 물을 때는? | What did you do last weekend? | What will you do this weekend? | What do you do every day? | What are you doing now? | did는 지난 일을 물을 때 씁니다.
어제 피자를 먹었다고 말할 때는? | I ate pizza yesterday. | I will eat pizza. | I'm eating pizza now. | I want some pizza. | ate는 eat의 지난 일을 나타내는 말입니다.
내일 할머니를 찾아갈 계획을 말할 때는? | I will visit my grandma tomorrow. | I visited my grandma yesterday. | I live with my grandma. | My grandma is kind. | will은 앞으로 할 일을 말할 때 씁니다.
이번 여름에 할 일을 물을 때는? | What will you do this summer? | What did you do last summer? | Do you like summer? | How was your summer? | What will you do?는 계획을 묻는 말입니다.
캠핑을 갈 계획이라고 말할 때는? | I'm going to go camping. | I went camping. | I don't like camping. | I was at the camp. | be going to는 '~할 계획이다'라는 뜻입니다.
커서 과학자가 되고 싶다고 말할 때는? | I want to be a scientist. | I met a scientist. | I am a scientist now. | I like science class. | want to be는 '~이 되고 싶다'라는 뜻입니다.
여행이 어땠는지 물을 때는? | How was your trip? | Where is your bag? | When is your trip? | Who is on the trip? | How was ...?는 지난 일이 어땠는지 묻는 말입니다.
여행이 아주 좋았다고 대답할 때는? | It was great. | It is a trip. | It will rain. | It was yesterday. | great은 '아주 좋은'이라는 뜻입니다.
`) });
