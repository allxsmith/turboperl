// What is on the pretend disk the first time, and after a reset. All of it is made up for this page.
(() => {
  const X = window.MAXX;

  X.SAMPLE = String.raw`; AUTOMAXX.DAT - the menus you see are built from this file.
; Change a line, save, and the menus change with it.
;
;   %  a menu title             ?  a password
;   *  an option in the menu    &  ask the user something
;   +  a DOS command to run     @  a time of day to run at
;   >  go to another menu       !  play back some keys
;   $  load another DAT file    ^  tie some keys to a letter
;   ;  a comment, like this one

%Main Menu
  *File manager: look around the disk
      !f
  *Write a letter
      >Writing Desk
  *Things to try on the disk
      >Disk Chores
  *Desk accessories
      >Desk Accessories
  *What a menu can do
      >What A Menu Can Do
  *Private: the password is SESAME
      ?SESAME
      >The Locked Menu
  *Programs from this site
      >Programs From This Site
  *Read me first
      +ed c:\readme.txt
      +menu

%Programs From This Site
  *Peg puzzle solver
      +pegs
      +menu
  *The notepad in a tab
      +notepad
      +menu
  *TRI Webtoy
      +webtoy
      +menu
  *Back to the main menu
      >Main Menu

%Writing Desk
  *Start a new letter
      &What should the letter be called? (up to 8 letters)
      +ed c:\letters\&1.txt
      +menu
  *Carry on with the letter to Aunt May
      +ed c:\letters\auntmay.txt
      +menu
  *See all the letters
      +dir c:\letters
      +pause
      +menu
  *The shopping list
      +ed c:\lists\shopping.txt
      +menu
  *Back to the main menu
      >Main Menu

%Disk Chores
  *What is on this disk?
      +dir c:\
      +pause
      +menu
  *Draw the directory tree
      +tree c:\
      +pause
      +menu
  *Copy the letters to the disk in drive A
      +copy c:\letters\*.txt a:\
      +dir a:\
      +pause
      +menu
  *Find a file anywhere
      &Which file? You can use * and ?
      +whereis &1
      +pause
      +menu
  *Back to the main menu
      >Main Menu

%Desk Accessories
  *Calculator
      +calc
      +menu
  *Calendar
      +calendar
      +menu
  *Pick your own colors
      +setup
      +menu
  *Back to the main menu
      >Main Menu

%What A Menu Can Do
  *Ask you something, then use the answer
      &What is your name?
      &And what are you having for dinner?
      +echo Good evening, &1.
      +echo The &2 will be ready at seven.
      +pause
      +menu
  *Remind you: pick it now, or wait for 1:15 pm
      @13:15 @13:25
      +beep
      +echo ╔══════ Staff Meeting ═══════╗
      +echo ║  time:     1:30 - 2:30     ║
      +echo ║  location: room 2001       ║
      +echo ║  bring briefing papers     ║
      +echo ╚════════════════════════════╝
      +pause
      +menu
  *Press keys for you: the letters, sorted by size
      +cd c:\letters
      +menu
      !fspsdsnag
  *Leave you at the DOS prompt
      +ver
      +echo Type MENU to come back.
  *Back to the main menu
      >Main Menu

%The Locked Menu
  *You got in. Have a look at the secret plan
      +type c:\work\secret.txt
      +pause
      +menu
  *Back to the main menu
      >Main Menu

; Ctrl and a letter plays these keys, wherever you are.
^L "\0\0"
^E "{alt+d}echo Hello from a macro{enter}"
`;

  const readme = `Welcome to AUTOMAXX on the web.

This is a new program that works the way the manual for
AUTOMAXX 3.41 (1990) says the old one did. It is not the old
program itself.

Drive C: and drive A: are pretend disks. They live in this
browser and nowhere else, and nothing on your own computer
is read or changed. So go ahead and erase something. You can
always get it back with <Tab>, and "Your setup" puts the
whole disk back the way it was.

THREE THINGS TO TRY

1. Make a menu of your own.
   On the menu screen choose "Change the menus".

2. Move some files.
   Press F for the file manager. Tag two or three files with
   the space bar, press O to copy, and pick a directory from
   the tree.

3. Type a DOS command.
   Press X, then type DIR and press <Enter>.

Press Esc to leave this file.
`;
  const help = `This file is where the 1990 program kept its online manual.
On the web, press Alt and H, or the Help button.
`;
  const macros = `SOME USEFUL MACROS

A macro is a letter with some keys tied to it. Put it on a
line of its own in AUTOMAXX.DAT, then hold Ctrl and press the
letter. Browsers keep some Ctrl letters for themselves, so
there is also a list of your macros: press Alt, then M.

  ^L "\\0\\0"          go on two menus (\\0 is F10)
  ^S "fspddg"        file manager, latest files first
  ^B "ftbt"          file manager, tag files up to here

\\1 to \\9 and \\0 are the function keys F1 to F10. For the
other keys, this web version uses names in braces:
{enter} {esc} {tab} {space} {up} {down} {left} {right}
{home} {end} {pgup} {pgdn} {del} {ins} {alt+c}
`;
  // The printer files. The old layout isn't in the pages of the manual we have, so this one is ours:
  // a name, a comma, then the codes to send, 27 being Esc.
  const pdf = (rows) => `; name of the option, then the codes to send\n${rows.map(([a, b]) => `${a}, ${b}`).join('\n')}\n`;
  const epson = pdf([['Emphasized on', '27 69'], ['Emphasized off', '27 70'], ['Condensed on', '15'], ['Condensed off', '18'], ['Double width on', '27 87 49'], ['Double width off', '27 87 48']]);
  const laser = pdf([['Emphasized on', '27 40 115 51 66'], ['Emphasized off', '27 40 115 48 66'], ['Condensed on', '27 38 107 50 83'], ['Condensed off', '27 38 107 48 83'], ['Reset the printer', '27 69']]);

  const f = (n, text, t, more) => ({n, t, b: X.toBytes(text), ...more});
  const exe = (n, runs, t, size) => ({n, t, r: runs, b: `MZ\x90\x00Stand-in made for the web version. Runs: ${runs}.\r\n`.padEnd(size, '\x00')});
  const d = (n, t, ...c) => ({n, t, c});

  X.fresh = () => ({
    v: 1, drive: 'C', cwd: {C: ['MAXX'], A: []}, look: {},
    drives: {
      A: {label: 'SPARE DISK', root: d('', '1990-11-10T09:00',
        f('README.TXT', 'The disk in drive A: is small, 360 KB, like the real ones.\nUse it to try copying from one drive to another.\n', '1990-11-10T09:05'),
        f('SCORES.TXT', 'BOWLING, FALL 1990\n\nWeek 1   141  156  149\nWeek 2   162  138  171\nWeek 3   155  180  144\n', '1990-10-25T21:40'))},
      C: {label: 'AUTOMAXX', root: d('', '1990-11-10T08:00',
        exe('COMMAND.COM', 'COMMAND', '1988-06-17T12:00', 25276),
        f('AUTOEXEC.BAT', 'ECHO OFF\nPROMPT $P$G\nPATH=C:\\MAXX;C:\\\nMENU\n', '1990-11-10T08:10'),
        f('CONFIG.SYS', 'FILES=20\nBUFFERS=20\n', '1990-11-10T08:10'),
        f('README.TXT', readme, X.now()),
        d('MAXX', '1990-11-10T08:15',
          exe('AUTOMAXX.EXE', 'AUTOMAXX', '1990-11-10T03:41', 110592),
          f('AUTOMAXX.DAT', X.SAMPLE, X.now()),
          f('SAMPLE.DAT', X.SAMPLE, '1990-11-10T03:41'),
          f('AUTOMAXX.HLP', help, '1990-11-10T03:41'),
          f('MACROS.DOC', macros, '1990-11-10T03:41'),
          f('MENU.BAT', 'echo off\nautomaxx %1 t=spnaseag s=3\nautotemp\n', '1990-11-10T03:41'),
          exe('ED.EXE', 'ED', '1990-11-10T03:41', 18944),
          exe('CALC.COM', 'CALC', '1990-11-10T03:41', 7310),
          exe('CALENDAR.COM', 'CALENDAR', '1990-11-10T03:41', 4822),
          exe('XDIR.EXE', 'XDIR', '1990-11-10T03:41', 14208),
          exe('SETUP.EXE', 'SETUP', '1990-11-10T03:41', 16890),
          exe('ENCRYPT.EXE', 'ENCRYPT', '1990-11-10T03:41', 9216),
          f('AUTOMAXX.PDF', epson, '1990-11-10T03:41'),
          f('EPSON-FX.PDF', epson, '1990-11-10T03:41'),
          f('HP-LASER.PDF', laser, '1990-11-10T03:41')),
        d('PROGRAMS', '1990-11-10T08:20',
          exe('PEGS.EXE', 'PEGS', '1990-11-10T08:20', 12288),
          exe('NOTEPAD.EXE', 'NOTEPAD', '1990-11-10T08:20', 2048),
          exe('WEBTOY.EXE', 'WEBTOY', '1990-11-10T08:20', 40960),
          exe('PKZIP.EXE', 'PKZIP', '1990-03-15T01:10', 34296),
          exe('PKUNZIP.EXE', 'PKUNZIP', '1990-03-15T01:10', 23528)),
        d('LETTERS', '1990-09-02T10:00',
          f('AUNTMAY.TXT', 'Dear Aunt May,\n\nThe new computer has arrived and it takes up the whole\ndining table. We have eaten on our laps since Tuesday.\n\nIt has forty megabytes, which the man in the shop says we\nwill never fill.\n\n', '1990-11-04T19:22'),
          f('LANDLORD.TXT', 'Dear Sir,\n\nThe tap in the kitchen still drips. I have now collected\neleven buckets. Please advise.\n', '1990-09-02T10:14'),
          f('SANTA.TXT', 'Dear Santa,\n\nA faster printer, please.\n\nP.S. Quieter would also do.\n', '1989-12-01T18:05')),
        d('LISTS', '1990-08-12T09:00',
          f('SHOPPING.TXT', 'Milk\nBread\nCoffee\nMore coffee\nBox of floppy disks\n', '1990-11-09T08:01'),
          f('RECORDS.TXT', 'Records lent out, and to whom\n\nThe piano one      Dave, since March\nThe loud one       Next door (they asked for it)\n', '1990-08-12T09:30'),
          f('BIRTHDAY.TXT', 'Birthdays to remember\n\nJan 14  Dave\nApr 2   Aunt May\nOct 30  The dog\n', '1990-08-12T09:44')),
        d('WORK', '1990-07-01T08:00',
          d('1989', '1989-01-03T08:00', f('REPORT.TXT', 'Report for 1989\n\nIt went well.\n', '1989-12-29T16:58')),
          d('1990', '1990-01-02T08:00',
            f('REPORT.TXT', 'Report for 1990\n\nIt is going well.\n', '1990-10-31T17:01'),
            f('REPORT.BAK', 'Report for 1990\n\nIt is going.\n', '1990-10-30T16:59')),
          f('MEETING.TXT', '╔══════ Staff Meeting ═══════╗\n║  time:     1:30 - 2:30     ║\n║  location: room 2001       ║\n║  bring briefing papers     ║\n╚════════════════════════════╝\n', '1990-11-09T12:50'),
          f('SECRET.TXT', 'THE SECRET PLAN\n\n1. Leave at four on Fridays.\n2. Tell nobody.\n', '1990-11-02T16:02', {a: 'R'})))},
    },
  });
})();
