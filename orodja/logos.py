import os,math
O='/home/claude/perun/public/codex/'
D='''<defs>
<linearGradient id="s" x1="0" y1="0" x2=".6" y2="1"><stop offset="0" stop-color="#fbfcfd"/><stop offset=".38" stop-color="#c3c8cd"/><stop offset=".55" stop-color="#eef1f3"/><stop offset="1" stop-color="#6f757c"/></linearGradient>
<linearGradient id="g" x1="0" y1="0" x2=".6" y2="1"><stop offset="0" stop-color="#ffe9a8"/><stop offset=".4" stop-color="#d6a23f"/><stop offset=".56" stop-color="#f6d27c"/><stop offset="1" stop-color="#85591a"/></linearGradient>
<linearGradient id="b" x1="0" y1="0" x2=".6" y2="1"><stop offset="0" stop-color="#f0bb8a"/><stop offset=".42" stop-color="#a9683a"/><stop offset=".58" stop-color="#d1935f"/><stop offset="1" stop-color="#532d15"/></linearGradient>
<radialGradient id="d" cx=".4" cy=".3" r=".9"><stop offset="0" stop-color="#34373c"/><stop offset=".6" stop-color="#1d1f23"/><stop offset="1" stop-color="#101114"/></radialGradient>
</defs>'''
K='#131417'
def pol(cx,cy,r,a): return cx+r*math.cos(a),cy+r*math.sin(a)
def ground(kind):
    if kind=='pantheon':
        return '<circle cx="100" cy="100" r="96" fill="url(#s)"/><circle cx="100" cy="100" r="92.5" fill="#0d0e10"/><circle cx="100" cy="100" r="90" fill="url(#d)"/>'
    if kind=='sanctuaries': # rampart of stakes with a gate at the bottom
        n=40;o=''
        for i in range(n):
            a=math.pi/2+(i+.5)*2*math.pi/n
            if i in(0,n-1):continue
            x,y=pol(100,100,89,a);o+=f'<path d="M-5.6 5V-4L0 -10L5.6 -4V5Z" transform="translate({x:.1f} {y:.1f}) rotate({math.degrees(a)+90:.1f})"/>'
        return f'<g fill="url(#b)">{o}</g><circle cx="100" cy="100" r="85" fill="#0d0e10"/><circle cx="100" cy="100" r="82" fill="url(#d)"/>'
    # hammered plate, uneven edge
    p='M22 14Q60 7 104 10Q150 6 181 16Q194 24 190 62Q195 104 191 142Q193 176 178 185Q140 194 98 190Q52 194 22 186Q8 176 10 138Q5 98 9 58Q7 22 22 14Z'
    rv=''.join(f'<circle cx="{x}" cy="{y}" r="4.6" fill="url(#s)"/>' for x in(27,173) for y in(29,171))
    return f'<path d="{p}" fill="url(#g)"/><path d="{p}" fill="url(#d)" transform="translate(4 4) scale(.96)"/>{rv}'
def mir(s): return f'{s}<g transform="translate(200 0) scale(-1 1)">{s}</g>'
def P(d,f='s',e=''): return f'<path d="{d}" fill="url(#{f})" {e}/>'
def C(d,w=3.4,c=K,e=''): return f'<path d="{d}" fill="none" stroke="{c}" stroke-width="{w}" stroke-linecap="round" stroke-linejoin="round" {e}/>'
def L(d,w,f='s',e=''): return f'<path d="{d}" fill="none" stroke="url(#{f})" stroke-width="{w}" stroke-linecap="round" stroke-linejoin="round" {e}/>'
X={}
X['perun']=('pantheon',
 mir(P('M92 62C74 58 60 44 52 24C34 44 26 70 30 100C32 118 38 132 46 142C54 120 70 106 92 104Z')+C('M80 70C64 66 53 56 46 45M80 96C62 98 50 106 42 118',2.6)+C('M66 83H82',2.6))
 +'<path d="M118 14L70 104H97L80 186L134 82H105Z" fill="#101114" stroke="#101114" stroke-width="12" stroke-linejoin="round"/>'+P('M118 14L70 104H97L80 186L134 82H105Z','g'))
X['veles']=('pantheon',
 mir(P('M88 74C60 80 34 66 30 24C18 40 14 70 32 90C48 108 74 104 90 96Z')+C('M29 44C27 47 23 49 20 50M29 58C26 62 21 65 17 66M36 71C33 75 28 80 23 81M46 80C44 86 40 91 36 93M58 84C57 90 55 96 52 99',2.4)
 +P('M70 102C54 98 42 102 32 114C46 122 62 122 74 114Z','b'))
 +P('M100 70C122 70 134 84 132 104C130 124 122 136 119 154C117 168 110 176 100 176C90 176 83 168 81 154C78 136 70 124 68 104C66 84 78 70 100 70Z','b')
 +mir(C('M76 104C82 100 88 102 92 108')+f'<ellipse cx="91" cy="156" rx="4" ry="5.5" fill="{K}"/>')+C('M100 80V124M92 84V104M108 84V104',2.4)+'<circle cx="100" cy="171" r="11" fill="none" stroke="url(#g)" stroke-width="4.6"/>')
def lat():
    o=''
    for k in range(-3,4): o+=f'M{100+k*20-62} 162L{100+k*20+62} 38M{100+k*20+62} 162L{100+k*20-62} 38'
    return o
X['mokos']=('pantheon',
 '<clipPath id="c"><circle cx="100" cy="100" r="86"/></clipPath><g clip-path="url(#c)">'+f'<path d="{lat()}" stroke="url(#b)" stroke-width="3" fill="none" opacity=".8"/></g>'
 +'<path d="M100 14C108 40 134 60 134 90C134 116 112 124 112 134H146V152H108L102 190H98L92 152H54V134H88C88 124 66 116 66 90C66 60 92 40 100 14Z" fill="#131417" stroke="#131417" stroke-width="9"/>'
 +P('M97 16H103L106 60H94ZM94 118H106L102 188H98Z','s')+P('M100 40C116 50 132 68 132 88C132 108 114 120 100 124C86 120 68 108 68 88C68 68 84 50 100 40Z','g')
 +C('M84 54L118 60M75 66L127 74M70 79L131 89M70 93L129 103M78 107L118 115',3)+P('M56 136Q100 126 144 136Q150 143 144 150Q100 160 56 150Q50 143 56 136Z','s')+C('M72 137V150M86 135V153M114 135V153M128 137V150',2.6))
def rays(n,r0,r1,w,f,off=0):
    o=''
    for i in range(n):
        a=360*i/n+off
        o+=f'<path d="M{-w} {-r0}C{-w*.2} {-(r0+r1)/2+3} {w*1.1} {-(r0+r1)/2-3} 0 {-r1}C{w*1.9} {-(r0+r1)/2} {w*.9} {-(r0+r1)/2+6} {w} {-r0}Z" transform="translate(100 100) rotate({a})" fill="url(#{f})"/>'
    return o
X['dazbog']=('pantheon',rays(8,42,84,9,'g')+rays(8,42,68,7,'b',22.5)+'<circle cx="100" cy="100" r="46" fill="#131417"/><circle cx="100" cy="100" r="42" fill="url(#g)"/><circle cx="100" cy="100" r="34" fill="#1a1b1f"/>'
 +''.join(f'<path d="M0 0C-13 -10 -13 -23 0 -33C13 -23 13 -10 0 0Z" transform="translate(100 100) rotate({60*i})" fill="url(#g)"/>' for i in range(6)))
X['stribog']=('pantheon',
 L('M22 82C52 62 78 96 112 72C132 58 128 34 108 36C94 38 94 56 108 56',9.5)+L('M18 112C54 92 88 122 132 98C160 82 158 54 136 54C122 56 122 72 134 74',9.5)+L('M28 140C62 122 96 148 142 124C164 112 174 124 168 136C162 146 148 142 150 132',9.5)
 +L('M44 164C74 150 104 168 130 154',7,'b')
 +'<g transform="rotate(-24 100 100)"><path d="M20 100H150" stroke="#131417" stroke-width="13"/><rect x="34" y="97.4" width="122" height="5.2" fill="url(#g)"/>'+P('M182 100L146 86L154 100L146 114Z','g','stroke="#131417" stroke-width="3"')+P('M18 88L34 88L46 100L34 112L18 112L30 100Z','g','stroke="#131417" stroke-width="3"')+'</g>')
def ring(r,w,f,a0,a1):
    x0,y0=pol(100,100,r,math.radians(a0));x1,y1=pol(100,100,r,math.radians(a1));return L(f'M{x0:.1f} {y0:.1f}A{r} {r} 0 {1 if a1-a0>180 else 0} 1 {x1:.1f} {y1:.1f}',w,f)
X['khors']=('pantheon','<circle cx="100" cy="92" r="58" fill="url(#g)"/><circle cx="100" cy="92" r="50" fill="#17181b"/><circle cx="100" cy="92" r="44" fill="none" stroke="url(#g)" stroke-width="2.6"/>'
 +'<path d="M24 136C60 118 140 118 176 136C160 166 130 184 100 184C70 184 40 166 24 136Z" fill="#17181b"/>'
 +'<path d="M22 100L36 90L42 74L51 86C62 90 70 98 84 100C104 98 122 94 136 98C152 92 166 92 182 84C176 102 164 110 148 112C152 122 164 126 178 124L174 133C158 136 146 134 136 124C120 128 104 130 90 128C78 132 66 140 50 142L46 134C58 130 66 124 70 118C60 116 54 112 48 106C40 108 30 108 24 106Z" fill="#17181b" stroke="#17181b" stroke-width="10" stroke-linejoin="round"/>'
 +P('M22 100L36 90L42 74L51 86C62 90 70 98 84 100C104 98 122 94 136 98C152 92 166 92 182 84C176 102 164 110 148 112C152 122 164 126 178 124L174 133C158 136 146 134 136 124C120 128 104 130 90 128C78 132 66 140 50 142L46 134C58 130 66 124 70 118C60 116 54 112 48 106C40 108 30 108 24 106Z')
 +f'<path d="M37 96L45 95L40 99Z" fill="{K}"/>'+C('M60 97L72 108M76 102L86 114M126 102L134 112',2.4)+L('M46 158C80 146 120 146 154 158',4,'b')+L('M62 170C86 162 114 162 138 170',3.4,'b'))
f=''
for i,(a,l) in enumerate([(-86,96),(-70,100),(-53,100),(-36,94),(-19,84)]):
    f+=f'<g transform="translate(86 128) rotate({a})"><path d="M0 -8C{l*.4} -15 {l*.8} -13 {l} 0C{l*.8} 9 {l*.4} 11 0 8Z" fill="url(#{"g" if i%2==0 else "b"})" stroke="#1b1d20" stroke-width="3"/><path d="M12 0H{l-16}" stroke="{K}" stroke-width="2.4" stroke-linecap="round"/></g>'
X['simargl']=('pantheon',f+P('M34 92L20 98L22 88L44 72L48 48L60 62C74 66 82 78 84 92C90 110 104 120 122 126C142 132 152 146 148 170H118C116 158 110 152 100 152L92 176H70L72 146C60 136 54 122 54 108C48 110 38 110 30 106Z','s','stroke="#1b1d20" stroke-width="3"')+f'<path d="M46 82L56 80L50 87Z" fill="{K}"/>'+C('M24 98L42 97',2.6)+L('M56 112C66 120 78 118 88 108',6.5,'g')+L('M146 158C168 158 176 140 164 130C156 124 148 132 154 138',7))
X['svarog']=('pantheon',
 P('M100 104C122 124 146 128 146 154C146 172 126 184 100 184C74 184 54 172 54 154C54 138 66 134 68 118C78 124 82 130 82 138C92 130 98 120 100 104Z','g')+'<path d="M100 136C110 148 120 152 118 164C116 174 108 178 100 178C92 178 84 174 82 164C81 154 94 150 100 136Z" fill="#1a1b1f"/>'
 +'<g transform="rotate(-32 100 78)">'+'<rect x="92" y="54" width="16" height="104" rx="4" fill="#17181b"/>'+P('M95 60H105L107 154H93Z','b')+P('M50 28L132 24L150 34V62L132 70L50 66Z','s')+C('M66 28V66M130 26V69',3)+'<path d="M88 24H112V70H88Z" fill="url(#g)"/>'+C('M88 38L112 56M112 38L88 56',2.6)+'</g>'
 +''.join(f'<circle cx="{x}" cy="{y}" r="{r}" fill="url(#g)"/>' for x,y,r in((40,120,3.6),(30,98,2.8),(160,120,3.4),(170,100,2.6),(152,142,2.6))))
prof='M100 44C84 34 66 38 56 52C50 60 52 66 48 74L36 90L46 94L43 102L48 107L45 114C48 124 62 124 70 130L74 146H100Z'
X['svantovit']=('pantheon',mir(P(prof,'b')+C('M56 74C62 70 68 70 74 74M46 106H58M64 128C70 118 76 108 78 92',2.8)+f'<circle cx="62" cy="80" r="2.8" fill="{K}"/>')
 +'<path d="M100 34C122 34 132 52 132 78C132 112 118 138 100 146C82 138 68 112 68 78C68 52 78 34 100 34Z" fill="url(#s)" stroke="#17181b" stroke-width="5"/>'
 +C('M78 74C86 66 94 68 96 76V104H104V76C106 68 114 66 122 74',4)+mir(f'<path d="M80 82Q87 76 93 83Q87 88 80 82Z" fill="{K}"/>')+C('M90 116H110M88 124L92 136M100 124V142M112 124L108 136',3)
 +P('M62 150H138V160H62Z','g')+P('M70 164H130L134 184H66Z','b')+L('M66 38C78 22 122 22 134 38',6,'g'))
def tf(x,y,sc,fr): 
    return f'<g transform="translate({x} {y}) scale({sc})"><path d="M0 -58C24 -58 32 -36 30 -8C28 24 14 48 0 62C-14 48 -28 24 -30 -8C-32 -36 -24 -58 0 -58Z" fill="url(#{fr})" stroke="#17181b" stroke-width="5"/><path d="M-33 -28H33V-9H-33Z" fill="url(#g)" stroke="#17181b" stroke-width="2.5"/><path d="M-25 12H25L21 27H-21Z" fill="url(#g)" stroke="#17181b" stroke-width="2.5"/><path d="M-4 -8L-6 9H6L4 -8" fill="none" stroke="{K}" stroke-width="3"/><path d="M-8 33L-5 48M8 33L5 48M0 33V54" stroke="{K}" stroke-width="3" stroke-linecap="round"/></g>'
X['triglav']=('pantheon',tf(56,92,.84,'b')+tf(144,92,.84,'b')+tf(100,88,1.12,'s')+L('M58 160C80 174 120 174 142 160',8,'g')+C('M66 160L70 169M80 165L83 174M95 168L97 177M110 168L112 177M124 165L126 173',2.4))
X['arkona']=('sanctuaries',P('M22 122C50 112 62 116 84 114C112 112 128 114 142 120L132 132L138 146L126 156L128 172C100 184 60 178 40 158C30 148 24 136 22 122Z')+C('M60 122V152M80 120V166M100 120V170M118 124V160',2.6)
 +P('M56 114V74H124V114Z','b')+C('M56 88H124M56 101H124',2.4)+f'<path d="M80 114V90H100V114Z" fill="{K}"/>'+P('M44 78L90 32L136 78L128 84L90 48L52 84Z','g')+P('M90 48L122 80H58Z','b')+C('M78 80V62M90 80V52M102 80V62',2.2)+L('M84 28L98 44M96 28L82 44',4.5,'g')
 +mir('')+L('M42 114V68M138 116V68',5,'b')+L('M136 154C148 148 154 160 166 152M132 168C142 162 150 172 158 164',4.4))
def gb(x,y,s,f): return f'<g transform="translate({x} {y}) scale({s})">'+P('M-24 0V-26H24V0Z','b','stroke="#17181b" stroke-width="2.6"')+C('M-24 -9H24M-24 -18H24',2)+f'<path d="M-6 0V-17H6V0Z" fill="{K}"/>'+P('M-32 -22L-3 -62H3L32 -22L25 -17L0 -50L-25 -17Z',f,'stroke="#17181b" stroke-width="2.6"')+P('M0 -50L20 -26H-20Z','b')+L('M-6 -66L6 -52M6 -66L-6 -52',4,f)+'</g>'
X['wolin']=('sanctuaries',gb(58,108,.9,'s')+gb(142,108,.9,'s')+gb(100,112,1.22,'g')+P('M34 128C28 118 30 112 38 108C40 120 48 128 62 130H138C152 128 160 120 162 108C170 112 172 118 166 128C158 146 142 152 128 152H72C58 152 42 146 34 128Z','b','stroke="#17181b" stroke-width="3"')+C('M44 134C60 142 140 142 156 134',2.6)+L('M50 162C64 154 72 168 86 161C100 154 108 168 122 161C134 155 142 166 150 161',4.4))
X['szczecin']=('sanctuaries',P('M20 136C30 104 46 96 62 98C78 100 86 120 92 138Z','b')+P('M180 136C170 104 154 96 138 98C122 100 114 120 108 138Z','b')+'<path d="M48 142C64 104 78 72 100 72C122 72 136 104 152 142Z" fill="url(#s)" stroke="#17181b" stroke-width="4"/>'+C('M84 92C78 104 72 118 68 130M100 90V132M116 92C122 104 128 118 132 130',2.6)
 +gb(100,78,.86,'g')+gb(50,102,.42,'g')+gb(150,102,.42,'g')+L('M32 150C52 140 66 158 86 149C106 140 120 158 140 149C152 144 160 150 168 148',5.4)+L('M50 166C66 158 78 172 96 165C112 158 124 172 148 163',4.6))
X['kumir']=('relics',P('M70 40C82 28 118 28 130 40L132 96C128 104 122 106 122 112L128 176H72L78 112C78 106 72 104 68 96Z','b')+C('M78 118L82 170M122 118L118 170M100 150V172',2.4)
 +f'<path d="M78 52H122V88C122 100 78 100 78 88Z" fill="{K}"/>'+P('M76 50H124V61H107V84H93V61H76Z','b')+mir(P('M82 68H91V73H82Z','g'))+L('M91 91H109',3.6,'g')+L('M80 122L100 134L120 122M80 136L100 148L120 136',4.2,'g')
 +mir(P('M34 176V130L41 120L48 130V176ZM52 176V140L58 131L64 140V176Z','s')))
X['srebrna-glava']=('relics','<path d="M100 26C138 26 152 56 150 90C148 132 126 166 100 176C74 166 52 132 50 90C48 56 62 26 100 26Z" fill="url(#s)"/>'
 +mir(C('M62 74C74 62 90 66 94 80V112L88 118',4.4)+f'<path d="M64 88Q76 78 88 89Q76 97 64 88Z" fill="{K}"/><circle cx="76" cy="88" r="2.8" fill="#eef1f3"/>'+C('M56 62C60 44 74 34 96 32M58 70C66 52 80 44 97 43',2.6)+C('M66 128C74 144 84 156 94 164M80 140C86 150 90 154 96 157',2.6))+C('M88 118H112M84 132C94 126 106 126 116 132',4)+C('M100 140V166',2.6))
m='M100 82C84 62 56 62 42 80C32 94 28 106 14 106C22 126 52 134 76 124C90 118 98 108 100 98Z'
X['zlati-brki']=('relics','<g transform="translate(0 2)">'+mir(P(m,'g')+C('M90 84C74 78 58 84 48 100M92 94C78 94 66 104 48 112M88 106C78 112 66 118 50 119',3))+L('M100 78V100',5,'s')+'</g>'+''.join(f'<circle cx="{x}" cy="{y}" r="{r}" fill="none" stroke="#4a4e55" stroke-width="2"/>' for x,y,r in((62,44,11),(104,36,8),(142,48,12),(58,158,10),(100,164,13),(146,156,9))))
q=P('M100 96L70 62C66 40 78 22 100 20C122 22 134 40 130 62Z','X')+C('M80 46C88 38 95 42 96 50V66H104V50C105 42 112 38 120 46M92 75H108',3.4)+mir(f'<circle cx="87" cy="53" r="3" fill="{K}"/>')
X['stirje-obrazi']=('relics',''.join(f'<g transform="rotate({90*i} 100 100)">{q.replace("#X","#s" if i%2==0 else "#b")}</g>' for i in range(4))+'<path d="M100 82L118 100L100 118L82 100Z" fill="url(#g)" stroke="#17181b" stroke-width="4"/>'+''.join(f'<path d="M0 -44L7 -56L0 -80L-7 -56Z" transform="translate(100 100) rotate({45+90*i})" fill="url(#g)"/>' for i in range(4)))
X['zlati-idol']=('relics','<path d="M100 18C146 24 160 64 158 104C156 148 136 180 100 184C64 180 44 148 42 104C40 64 54 24 100 18Z" fill="url(#b)"/>'+C('M100 27C138 34 150 68 149 104C147 144 130 170 100 175C70 170 53 144 51 104C50 68 62 34 100 27Z',2.4)+'<path d="M100 38C130 46 140 74 138 104C136 138 124 160 100 164C76 160 64 138 62 104C60 74 70 46 100 38Z" fill="#111215"/>'
 +P('M100 48C112 48 118 58 116 70C115 80 110 86 108 90C120 94 124 104 122 118L118 156H82L78 118C76 104 80 94 92 90C90 86 85 80 84 70C82 58 88 48 100 48Z','g')+C('M85 64H115M92 71H94M106 71H108M100 70V77M95 82H105M82 108C92 120 108 120 118 108M84 134H116M84 144H116',2.8)
 +L('M20 62C28 80 24 110 30 132M180 62C172 80 176 110 170 132',3.6,'b'))
for n,(k,b) in X.items():
    os.makedirs(O+k,exist_ok=True)
    open(f'{O}{k}/{n}-logo.svg','w').write(f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200" width="512" height="512">{D}{ground(k)}{b}</svg>\n')
h='<body style="margin:0;background:#131417;display:grid;grid-template-columns:repeat(6,200px);gap:8px;padding:8px">'+''.join(f'<img src="file://{O}{k}/{n}-logo.svg" width=200>' for n,(k,_) in X.items())+'</div><div style="grid-column:1/-1">'+''.join(f'<img src="file://{O}{k}/{n}-logo.svg" width=44 style="margin:4px">' for n,(k,_) in X.items())+'</div>'
open('logos.html','w').write(h)
