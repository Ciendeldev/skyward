/** Diálogos originales del compañero persistente y controles del dock. */
const filas: [string,string,string,string][] = [
["Ocultar más acciones","Ocultar mais ações","Hide more actions","追加操作を隠す"],
["Mostrar ingreso y transferencia","Mostrar receita e transferência","Show income and transfer","収入と振替を表示"],
["Menos","Menos","Less","閉じる"],
  [
    "Compañera y acciones rápidas",
    "Companheira e ações rápidas",
    "Companion and quick actions",
    "仲間とクイック操作"
  ],
  [
    "Registro rápido",
    "Registro rápido",
    "Quick entry",
    "クイック入力"
  ],
  [
    "Registrar un gasto",
    "Registrar uma despesa",
    "Record an expense",
    "支出を記録"
  ],
  [
    "Registrar un ingreso",
    "Registrar uma receita",
    "Record income",
    "収入を記録"
  ],
  [
    "Transferir entre mis cuentas",
    "Transferir entre minhas contas",
    "Transfer between my accounts",
    "自分の口座間で振替"
  ],
  [
    "Minimizar compañera",
    "Minimizar companheira",
    "Minimize companion",
    "仲間を小さく表示"
  ],
  [
    "Mostrar diálogo de Frieren",
    "Mostrar fala da Frieren",
    "Show Frieren’s dialogue",
    "フリーレンの会話を表示"
  ],
  [
    "Descansar a Frieren",
    "Deixar Frieren descansar",
    "Let Frieren rest",
    "フリーレンを休ませる"
  ],
  [
    "Hablar con Frieren",
    "Conversar com Frieren",
    "Talk to Frieren",
    "フリーレンと話す"
  ],
  [
    "Tocá a Frieren para otra frase",
    "Toque na Frieren para outra frase",
    "Tap Frieren for another line",
    "フリーレンをタップすると別の話が聞けます"
  ],
  [
    "Otra frase",
    "Outra frase",
    "Another line",
    "別の話"
  ],
  [
    "Volver a llamar a Frieren",
    "Chamar Frieren de volta",
    "Call Frieren back",
    "フリーレンを呼び戻す"
  ],
  [
    "Traje mi grimorio. Vos traé los números; yo pongo la cara de sabia.",
    "Trouxe meu grimório. Você traz os números; eu faço cara de sábia.",
    "I brought my grimoire. You bring the numbers; I’ll bring the wise expression.",
    "魔導書を持ってきたよ。数字は任せる。賢そうな顔は私がするね。"
  ],
  [
    "Un día a la vez. Mil años de experiencia y sigo usando esa técnica.",
    "Um dia de cada vez. Mil anos de experiência e ainda uso essa técnica.",
    "One day at a time. A thousand years of experience, and I still use that technique.",
    "一日ずつ。千年たっても、まだこの方法を使ってるよ。"
  ],
  [
    "El mapa del viaje está acá. Podemos mirarlo sin apurarnos.",
    "O mapa da viagem está aqui. Podemos olhar sem pressa.",
    "Here’s the map of our journey. We can take our time looking at it.",
    "旅の地図はここにあるよ。ゆっくり見ていこう。"
  ],
  [
    "La memoria humana dura poco. Por eso inventaron los registros. Y las notas pegadas.",
    "A memória humana dura pouco. Por isso inventaram os registros. E os bilhetinhos.",
    "Human memory is brief. That’s why records were invented. And sticky notes.",
    "人の記憶は短いね。だから記録が生まれたんだ。付箋も。"
  ],
  [
    "Cada movimiento cuenta una historia. Algunos capítulos son simplemente pan.",
    "Cada movimentação conta uma história. Alguns capítulos são só pão mesmo.",
    "Every transaction tells a story. Some chapters are simply bread.",
    "取引にはそれぞれ物語があるね。ただパンを買うだけの章もあるけど。"
  ],
  [
    "Si un número quedó torcido, se puede editar. Hasta los grimorios tienen tachones.",
    "Se um número ficou errado, dá para editar. Até os grimórios têm rasuras.",
    "If a number came out wrong, you can edit it. Even grimoires have crossed-out lines.",
    "数字を間違えても直せるよ。魔導書にだって訂正はあるから。"
  ],
  [
    "Varias bolsas, un mismo viaje. Mi trabajo es no confundirlas con cofres mímicos.",
    "Várias bolsas, uma só viagem. Meu trabalho é não confundi-las com baús mímicos.",
    "Several bags, one journey. My job is not to mistake them for mimic chests.",
    "袋はいくつもあっても、旅はひとつ。ミミックと間違えないのが私の仕事だね。"
  ],
  [
    "Mover plata entre tus cuentas es cambiarla de bolsillo. No apareció una compra nueva.",
    "Mover dinheiro entre suas contas é trocar de bolso. Não surgiu uma compra nova.",
    "Moving money between your accounts is changing pockets. It doesn’t create a new purchase.",
    "口座間の振替は、ポケットを移し替えるようなもの。新しく買い物したわけではないよ。"
  ],
  [
    "Revisar los saldos lleva menos tiempo que ordenar mi colección de bastones.",
    "Conferir os saldos leva menos tempo que organizar minha coleção de cajados.",
    "Checking balances takes less time than sorting my staff collection.",
    "残高を見るほうが、私の杖のコレクションを片づけるより早いね。"
  ],
  [
    "Un presupuesto es un mapa. Si cambia el camino, podemos dibujarlo de nuevo.",
    "O orçamento é um mapa. Se o caminho mudar, podemos desenhá-lo de novo.",
    "A budget is a map. If the path changes, we can redraw it.",
    "予算は地図みたいなもの。道が変わったら、描き直せばいいよ。"
  ],
  [
    "Traje provisiones para el viaje. Fern insiste en que también anote cuánto costaron.",
    "Trouxe provisões para a viagem. Fern insiste que eu também anote quanto custaram.",
    "I brought supplies for the journey. Fern insists I also write down what they cost.",
    "旅の食料を持ってきたよ。フェルンには、値段も記録するように言われてる。"
  ],
  [
    "Los planes se pueden ajustar. Incluso mi siesta de cien años fue más corta de lo previsto.",
    "Os planos podem mudar. Até minha soneca de cem anos foi mais curta do que eu esperava.",
    "Plans can be adjusted. Even my hundred-year nap was shorter than expected.",
    "予定は変えていいんだよ。百年の昼寝だって、予定より短くなることはあるから。"
  ],
  [
    "Los tesoros grandes también se juntan de a poquito. Lo comprobé durante siglos.",
    "Os grandes tesouros também se juntam aos poucos. Comprovei isso durante séculos.",
    "Great treasures can grow a little at a time. I spent centuries confirming that.",
    "大きな宝物も、少しずつ集まるよ。何百年もかけて確かめたから。"
  ],
  [
    "Una meta con nombre ya parece el título de una aventura.",
    "Uma meta com nome já parece o título de uma aventura.",
    "A goal with a name already sounds like an adventure title.",
    "名前のついた目標って、それだけで冒険の題名みたいだね。"
  ],
  [
    "Puedo esperar a que crezca este tesoro. Esperar es una de mis especialidades.",
    "Posso esperar esse tesouro crescer. Esperar é uma das minhas especialidades.",
    "I can wait for this treasure to grow. Waiting is one of my specialties.",
    "この宝物が増えるのを待っているよ。待つのは得意なんだ。"
  ],
  [
    "Hay hechizos que se repiten. También suscripciones. Conviene saber cuáles siguen activas.",
    "Alguns feitiços se repetem. Assinaturas também. É bom saber quais continuam ativas.",
    "Some spells repeat. So do subscriptions. It helps to know which ones are still active.",
    "繰り返す魔法もあれば、定期購読もあるね。今も続いているものを確認しておこう。"
  ],
  [
    "Los pagos automáticos se ponen al día cuando abrís la app. Mi magia también tiene horarios.",
    "Os pagamentos automáticos são atualizados ao abrir o app. Minha magia também tem horários.",
    "Automatic payments catch up when you open the app. My magic has office hours too.",
    "自動支払いの記録はアプリを開くと更新されるよ。私の魔法にも受付時間があるんだ。"
  ],
  [
    "Anotar una vez y recordar después. Un hechizo pequeño, bastante útil.",
    "Anotar uma vez e lembrar depois. Um feitiço pequeno, bem útil.",
    "Write it down once, remember it later. A small spell, quite useful.",
    "一度記録して、あとで思い出す。小さな魔法だけど、便利だね。"
  ],
  [
    "Un descuento es simpático. Un reintegro recibido es todavía más concreto.",
    "Um desconto é legal. Um cashback recebido é ainda mais concreto.",
    "A discount is nice. Cashback that has actually arrived is even more tangible.",
    "割引はうれしいね。実際に届いた還元金は、もっと確かなものだよ。"
  ],
  [
    "Leí la letra pequeña del beneficio. Era casi tan larga como un pergamino élfico.",
    "Li as letras miúdas do benefício. Eram quase tão longas quanto um pergaminho élfico.",
    "I read the benefit’s fine print. Almost as long as an elven scroll.",
    "特典の細かい条件を読んだよ。エルフの巻物くらい長かった。"
  ],
  [
    "Podemos revisar fechas y topes antes de elegir. Sin duelo de hechiceros.",
    "Podemos conferir datas e limites antes de escolher. Sem duelo de magos.",
    "We can check dates and caps before choosing. No wizard duel required.",
    "選ぶ前に、日付と上限を確認しよう。魔法使いの決闘は必要ないよ。"
  ],
  [
    "Viajar en grupo es lindo. Saber quién pagó la cena también.",
    "Viajar em grupo é bom. Saber quem pagou o jantar também.",
    "Travelling together is lovely. Knowing who paid for dinner is nice too.",
    "みんなで旅をするのはいいね。夕食を誰が払ったか、分かるのもいいことだよ。"
  ],
  [
    "Dividir la cuenta requiere menos magia cuando todos los números están acá.",
    "Dividir a conta exige menos magia quando todos os números estão aqui.",
    "Splitting the bill takes less magic when all the numbers are here.",
    "数字が全部そろっていれば、割り勘に必要な魔法も少なくて済むね。"
  ],
  [
    "Un resumen claro evita conversaciones de trescientos años.",
    "Um resumo claro evita conversas de trezentos anos.",
    "A clear summary can save a three-hundred-year conversation.",
    "分かりやすい集計があれば、三百年も話し合わなくて済むね。"
  ],
  [
    "Dejar anotado quién debe qué es una forma bastante amable de cuidar la memoria.",
    "Anotar quem deve o quê é um jeito bem gentil de cuidar da memória.",
    "Writing down who owes what is a rather kind way to look after our memories.",
    "誰が何を借りているか記録しておくのは、記憶へのやさしい気遣いだね。"
  ],
  [
    "Una devolución es un paso del viaje. La anotamos y seguimos.",
    "Uma devolução é um passo da viagem. A gente anota e segue.",
    "A repayment is one step of the journey. We record it and carry on.",
    "返済も旅の一歩だよ。記録したら、また先へ進もう。"
  ],
  [
    "Las fechas humanas llegan rápido. Por eso está bien tenerlas a la vista.",
    "As datas humanas chegam rápido. Por isso é bom deixá-las à vista.",
    "Human deadlines arrive quickly. It’s good to keep them in sight.",
    "人の期日はすぐにやってくるね。見えるところに置いておくといいよ。"
  ],
  [
    "Los gráficos cuentan lo que pasó. Yo todavía estoy aprendiendo a no llamarlos runas.",
    "Os gráficos contam o que aconteceu. Ainda estou aprendendo a não chamá-los de runas.",
    "Charts tell us what happened. I’m still learning not to call them runes.",
    "グラフは過去のことを教えてくれるね。まだつい、ルーン文字って呼びそうになるよ。"
  ],
  [
    "Podemos mirar el mes con curiosidad. Los números no necesitan un sermón.",
    "Podemos olhar o mês com curiosidade. Os números não precisam de sermão.",
    "We can look at the month with curiosity. Numbers don’t need a lecture.",
    "今月をちょっと興味深く眺めてみよう。数字にお説教はいらないからね。"
  ],
  [
    "Busqué un hechizo para entender mis hábitos. Resultó ser este gráfico.",
    "Procurei um feitiço para entender meus hábitos. Era este gráfico.",
    "I searched for a spell to understand my habits. It turned out to be this chart.",
    "自分の習慣を知る魔法を探していたんだ。このグラフのことだったみたい。"
  ],
  [
    "Elegí la luz, el idioma y el ritmo. El grimorio tiene que ser cómodo para vos.",
    "Escolha a luz, o idioma e o ritmo. O grimório tem que ser confortável para você.",
    "Choose the light, language and pace. Your grimoire should feel comfortable.",
    "明るさも言葉もペースも、好きに選んでね。魔導書は使いやすいのが一番だよ。"
  ],
  [
    "Hacer una copia de seguridad es como llevar un segundo mapa. Muy poco dramático, muy útil.",
    "Fazer uma cópia de segurança é como levar um segundo mapa. Sem drama, muito útil.",
    "Making a backup is like carrying a spare map. Not dramatic, very useful.",
    "バックアップは予備の地図みたいなもの。地味だけど、とても役に立つよ。"
  ],
  [
    "Si querés tranquilidad, podés minimizarme. No me ofendo; aprovecho para descansar.",
    "Se quiser sossego, pode me minimizar. Não me ofendo; aproveito para descansar.",
    "If you want some quiet, you can minimize me. No offense taken; I’ll get some rest.",
    "静かにしたいときは、私を小さくしてね。気にしないよ。休めるし。"
  ],
  [
    "Encontré un hechizo para ordenar recibos. Se llama «anotarlos». Bastante ingenioso.",
    "Achei um feitiço para organizar recibos. Chama-se «anotar». Bem engenhoso.",
    "I found a spell for organizing receipts. It’s called “writing them down.” Quite clever.",
    "領収書を整理する魔法を見つけたよ。「記録する」っていうんだ。よくできてるね。"
  ],
  [
    "El café se enfrió mientras buscaba un hechizo para calentarlo. Hay métodos más rápidos.",
    "O café esfriou enquanto eu procurava um feitiço para aquecê-lo. Existem métodos mais rápidos.",
    "My coffee went cold while I searched for a warming spell. There are quicker methods.",
    "温める魔法を探しているうちに、コーヒーが冷めちゃった。もっと早い方法もあるね。"
  ],
  [
    "Estoy acá si querés otra frase. También sé quedarme callada; practiqué durante siglos.",
    "Estou aqui se quiser outra frase. Também sei ficar quieta; pratiquei por séculos.",
    "I’m here if you’d like another line. I can be quiet too; I practiced for centuries.",
    "また話したくなったら、ここにいるよ。黙っているのも得意。何百年も練習したから。"
  ]
]
export const companero: Record<string,{pt:string;en:string;ja:string}> = Object.fromEntries(filas.map(([es,pt,en,ja]) => [es,{pt,en,ja}]))
