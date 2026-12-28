/* 이럴 땐 영어로 — 4영02-05, 4영02-06, 4영02-07 함께 */
'use strict';
// 한 줄에 하나: 문제 | 정답 | 오답 | 오답 | 오답 | 까닭
courseQuiz({ pool: CK.rows(`
처음 만난 친구에게 내 이름을 알려 줄 때는? | My name is Jina. | How are you? | See you later. | It is a book. | My name is 뒤에 이름을 말합니다.
친구의 이름을 물을 때는? | What's your name? | How old are you? | What time is it? | Where are you? | 이름을 물을 때는 What's your name?이라고 합니다.
처음 만나 반갑다고 인사할 때는? | Nice to meet you. | Good night. | I'm sorry. | Goodbye. | '만나서 반가워요.'라는 뜻입니다.
나이가 열 살이라고 말할 때는? | I am ten years old. | I have ten books. | I am tall. | It is ten o'clock. | 나이는 I am ... years old.로 말합니다.
친구의 나이를 물을 때는? | How old are you? | How are you? | Who are you? | What color is it? | How old는 '몇 살'이라는 뜻입니다.
엄마를 친구에게 소개할 때는? | This is my mom. | This is my dog. | That is a desk. | I am a mom. | This is ...로 옆에 있는 사람을 소개합니다.
옆에 있는 남동생을 소개할 때는? | He is my brother. | She is my sister. | It is my bag. | He is my father. | 남자를 가리킬 때는 He를 씁니다.
언니가 키가 크다고 말할 때는? | She is tall. | She is short. | He is tall. | It is long. | 여자를 가리킬 때는 She를 쓰고, 키가 큰은 tall입니다.
내 가방이 빨간색이라고 말할 때는? | My bag is red. | My bag is big. | My hat is red. | I like bags. | '내 가방은 빨간색이에요.'라는 뜻입니다.
멀리 있는 새를 가리켜 무엇인지 말할 때는? | That is a bird. | This is a pen. | I am a bird. | I can fly. | 멀리 있는 것은 That으로 가리킵니다.
물건이 무엇인지 물을 때는? | What is this? | Who is he? | How old are you? | Where is it? | What은 '무엇'이라는 뜻입니다.
내가 강아지를 기른다고 말할 때는? | I have a dog. | I am a dog. | I see a cat. | I like cats. | have는 '가지고 있다, 기르다'라는 뜻입니다.
내가 사과를 좋아한다고 말할 때는? | I like apples. | I don't like apples. | I like bananas. | I have a book. | like는 '좋아하다'라는 뜻입니다.
내가 수영할 수 있다고 말할 때는? | I can swim. | I can't swim. | I can sing. | Can you swim? | can은 '할 수 있다'는 뜻입니다.
친구에게 앉으라고 말할 때는? | Sit down, please. | Stand up, please. | Come in. | Go out. | Sit down은 '앉으세요'라는 뜻입니다.
친구에게 일어서라고 말할 때는? | Stand up, please. | Sit down, please. | Be quiet. | Close the door. | Stand up은 '일어서세요'라는 뜻입니다.
문을 열어 달라고 말할 때는? | Open the door, please. | Close the door, please. | Open the book, please. | Wash your hands. | open은 '열다', door는 '문'입니다.
창문을 닫아 달라고 말할 때는? | Close the window, please. | Open the window, please. | Close your book. | Look at the window. | close는 '닫다', window는 '창문'입니다.
도서관에서 떠드는 친구에게 할 말은? | Be quiet, please. | Sing a song, please. | Run fast! | Let's dance. | Be quiet는 '조용히 하세요'라는 뜻입니다.
복도에서 뛰는 친구에게 할 말은? | Don't run. | Run, please. | Don't sing. | Let's run. | Don't는 '하지 마세요'라는 뜻입니다.
밥 먹기 전에 손을 씻으라고 말할 때는? | Wash your hands. | Clap your hands. | Touch your nose. | Raise your hand. | wash는 '씻다'라는 뜻입니다.
칠판을 보라고 말할 때는? | Look at the board. | Listen to me. | Open the door. | Sit on the chair. | look at은 '보다'라는 뜻입니다.
내 말을 잘 들으라고 말할 때는? | Listen carefully. | Look at this. | Stand up. | Go home. | listen은 '듣다'라는 뜻입니다.
함께 축구하자고 말할 때는? | Let's play soccer. | I don't like soccer. | Don't play soccer. | This is a ball. | Let's는 '함께 하자'고 할 때 씁니다.
손을 들라고 말할 때는? | Raise your hand. | Wash your hands. | Shake your legs. | Close your eyes. | raise는 '들다'라는 뜻입니다.
생일 선물을 받아 기쁠 때는? | I'm happy. | I'm sad. | I'm angry. | I'm hungry. | happy는 '행복한, 기쁜'이라는 뜻입니다.
아끼던 장난감을 잃어버려 슬플 때는? | I'm sad. | I'm happy. | I'm ten. | I'm full. | sad는 '슬픈'이라는 뜻입니다.
배가 고플 때는? | I'm hungry. | I'm thirsty. | I'm sleepy. | I'm cold. | hungry는 '배고픈'이라는 뜻입니다.
목이 마를 때는? | I'm thirsty. | I'm hungry. | I'm happy. | I'm tall. | thirsty는 '목마른'이라는 뜻입니다.
졸릴 때는? | I'm sleepy. | I'm angry. | I'm hungry. | I'm fast. | sleepy는 '졸린'이라는 뜻입니다.
동생이 내 그림을 망가뜨려 화가 날 때는? | I'm angry. | I'm happy. | I'm sleepy. | I'm fine. | angry는 '화난'이라는 뜻입니다.
친구에게 기분을 물을 때는? | How are you? | How old are you? | Who are you? | What is it? | How are you?는 안부나 기분을 묻는 말입니다.
도움을 받아 고마울 때는? | Thank you. | I'm sorry. | Good morning. | No, I can't. | 고마울 때는 Thank you.라고 합니다.
친구의 발을 밟아 미안할 때는? | I'm sorry. | Thank you. | Good job! | You're welcome. | 미안할 때는 I'm sorry.라고 합니다.
친구가 "Thank you."라고 할 때 대답은? | You're welcome. | I'm sorry. | Goodbye. | Yes, I am. | '천만에요.'라는 뜻입니다.
아침에 선생님을 만났을 때 인사는? | Good morning. | Good night. | Goodbye. | See you tomorrow. | 아침 인사는 Good morning.입니다.
잠자기 전에 하는 인사는? | Good night. | Good morning. | Hello. | Nice to meet you. | '안녕히 주무세요.'라는 뜻입니다.
친구가 달리기에서 이겨 칭찬할 때는? | Good job! | I'm sorry. | Sit down. | Be careful. | '잘했어요!'라는 뜻입니다.
`) });
