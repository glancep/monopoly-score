$(function() {
	// Constants ////////////////////////////////////////
	var BANK = 0;
	var FREE_PARKING = 1;
	var ALL_PLAYERS = 2;
	var FIRST_PLAYER = 3;
	var KEY_PLAYER_LIST = 'allPlayers';
	var KEY_PLAYERS = 'players';
	var KEY_LOG = 'log';

	// Globals ////////////////////////////////////////

	////////////////////////////////////////////////////////////////////////////////
	// Main page
	var _mainPage = {
		players: [],
		fromIndex: null,
		toIndex: null,
		log: [],
		winCash: null,

		load: function() {
			_mainPage.loadPlayers();
			_mainPage.loadLog();
			_mainPage.reloadPlayerList();
		},

		transferFrom: function(e) {
			_mainPage.fromIndex = $(this).attr('index');
			jqt.goTo('#divTransferTo', 'slide');
		},

		getPlayerIndex: function(p) {
			for(var i = 0; i < _mainPage.players.length; i++)
				if(_mainPage.players[i].name == p)
					return i;
			return -1;
		},

		reloadPlayerList: function() {
			var $list = $('#divMain #playerList');
			$list.empty();
			// Determine current winning cash amount
			_mainPage.winCash = 0;
			for(var i = 0; i < _mainPage.players.length; i++)
				_mainPage.winCash = Math.max(_mainPage.winCash, _mainPage.players[i].cash);
			// Add player to list
			for(var i = 0; i < _mainPage.players.length; i++)
				$list.append(_mainPage.buildPlayerHtml(i, _mainPage.players[i]));
			$('#divMain #playerList a').click(_mainPage.transferFrom);
		},

		buildPlayerHtml: function(i, p) {
			var c = (i >= FIRST_PLAYER ? 'arrow' : 'forward')
				+ (i >= FIRST_PLAYER ? ' mono_player' : '')
				+ (p.cash < 0 ? ' mono_neg' : '')
				+ (i >= FIRST_PLAYER && p.cash >= _mainPage.winCash ? ' mono_win' : '');
			return '<li class="' + c + '"><a href="#" index="' + i + '" class="' + c + '"><span>' + p.name + '</span><small>' + (p.cash != null ? '$' + p.cash : '') + '</small></a></li>';
		},

		resetGame: function() {
			if(confirm('Are you sure you want to reset the game?')) {
				for(var i = 0; i < _mainPage.players.length; i++)
					_mainPage.players[i].cash = (_mainPage.players[i].cash != null ? 0 : null);
				_mainPage.log = [];
				_mainPage.savePlayers();
				_mainPage.saveLog();
				_mainPage.reloadPlayerList();
			}
		},

		savePlayers: function() {
			var data = $.map(_mainPage.players, function(log) {return [log.name, log.cash].join(',');}).join(':');
			localStorage.setItem(KEY_PLAYERS, data);
		},

		loadPlayers: function() {
			var data = localStorage.getItem(KEY_PLAYERS, data);
			if(data) {
				_mainPage.players = $.map(data.split(':'), function(log) {log = log.split(','); return {name: log[0], cash: (log[1] ? parseInt(log[1]) : null)};});
			} else {
				_mainPage.players.push({name: 'The Bank', cash: null});
				_mainPage.players.push({name: 'Free Parking', cash: 0});
				_mainPage.players.push({name: 'All Players', cash: null});
			}
		},

		saveLog: function() {
			// Join log into string like: 0,1,200:2,4,300...
			var data = $.map(_mainPage.log, function(log) {return log.join(',');}).join(':');
			localStorage.setItem(KEY_LOG, data);
		},

		loadLog: function() {
			var data = localStorage.getItem(KEY_LOG, data);
			_mainPage.log = [];
			if(data) {
				data = data.split(':');
				$.each(data, function(i, log) {_mainPage.log.push(log.split(','));});
			}
		}
	};

	_mainPage.load();
	$('#divMain #btnReset').click(_mainPage.resetGame);
	////////////////////////////////////////////////////////////////////////////////

	////////////////////////////////////////////////////////////////////////////////
	// Add/Remove page
	var _addRemovePage = {
		load: function() {
			_addRemovePage.populatePlayers();
		},

		populatePlayers: function(e) {
			var $list = $('#divAddRemove #addRemoveList');
			$list.empty();
			if(localStorage.getItem(KEY_PLAYER_LIST)) {
				var p = localStorage.getItem(KEY_PLAYER_LIST).split(',').sort();
				for(var i = 0; i < p.length; i++) {
					var c = (_mainPage.getPlayerIndex(p[i]) >= 0 ? 'mono_del' : 'mono_add')
					$list.append('<li><a href="#"><div class="' + c + '">' + p[i] +'</div></a></li>');
				}
			}
			$('#divAddRemove #addRemoveList a').click(_addRemovePage.togglePlayer);
		},

		togglePlayer: function(e) {
			var $elm = $(this).find('div');
			if($elm.hasClass('mono_del'))
				$elm.toggleClass('mono_del_conf');
			else if($elm.hasClass('mono_add'))
				$elm.toggleClass('mono_add_conf');
		},

		updatePlayers: function() {
			var $add = $('#divAddRemove .mono_add_conf');
			var $del = $('#divAddRemove .mono_del_conf');
			var conf = true;

			if(_mainPage.log.length > 0 && ($add.length > 0 || $del.length > 0))
				conf = confirm('Adding or removing players will clear the log. Are you sure?');

			if(conf) {
				$add.each(function() {
					_mainPage.players.push({name: $(this).text(), cash: 0});
				});
				$del.each(function() {
					_mainPage.players.splice(_mainPage.getPlayerIndex($(this).text()), 1);
				});

				_mainPage.log = [];
				_mainPage.savePlayers();
				_mainPage.saveLog();

				_mainPage.reloadPlayerList();
				jqt.goBack();
			}
		}
	};

	$('#divAddRemove').bind('pageAnimationStart', function(event, info) {
		if(info.direction == 'in')
			_addRemovePage.load();
	});
	$('#divAddRemove #btnDone').click(_addRemovePage.updatePlayers);
	////////////////////////////////////////////////////////////////////////////////

	////////////////////////////////////////////////////////////////////////////////
	// Manage page
	var _managePage = {
		load: function() {
			$('#divManage #txtNewPlayer').val('');
			_managePage.populatePlayers();
		},

		populatePlayers: function(e) {
			var $list = $('#divManage #removeList');
			$list.empty();
			if(localStorage.getItem(KEY_PLAYER_LIST)) {
				var p = localStorage.getItem(KEY_PLAYER_LIST);
				if(p) {
					p = p.split(',').sort();
					for(var i = 0; i < p.length; i++)
						$list.append('<li><a href="#"><div class="mono_del">' + p[i] +'</div></a></li>');
				}
			}
			$('#divManage #removeList a').click(_managePage.togglePlayer);
		},

		togglePlayer: function(e) {
			$(this).find('div').toggleClass('mono_del_conf');
		},

		savePlayer: function() {
			var $txt = $('#divManage #txtNewPlayer');
			var p = $txt.val().replace(/[^a-z0-9]/ig, '');
			if(p) {
				var re = new RegExp('\\b' + p + '\\b', 'gi');
				var plist = localStorage.getItem(KEY_PLAYER_LIST);
				if(!plist || !plist.match(re)) {
					localStorage.setItem(KEY_PLAYER_LIST, (plist ? plist + ',' : '') + p);
					_managePage.populatePlayers();
				}
			}
			$txt.val('');
			scrollTo(0, 0);
		},

		removePlayers: function() {
			var p = localStorage.getItem(KEY_PLAYER_LIST);
			if(p) {
				p = p.split(',').sort();
				$('#divManage .mono_del_conf').each(function() {
					p.splice($.inArray($(this).text(), p), 1);
				});
				localStorage.setItem(KEY_PLAYER_LIST, p.join(','));
			}
			jqt.goBack();
		}
	};

	$('#divManage').bind('pageAnimationStart', function(event, info) {
		if(info.direction == 'in')
			_managePage.load();
	});
	$('#divManage #btnSavePlayer').click(_managePage.savePlayer);
	$('#divManage #btnDone').click(_managePage.removePlayers);
	////////////////////////////////////////////////////////////////////////////////

	////////////////////////////////////////////////////////////////////////////////
	// Transfer To page
	var _transferToPage = {
		load: function() {
			$('#divTransferTo #fromName').text(_mainPage.players[_mainPage.fromIndex].name);
			_transferToPage.loadPlayerList();
		},

		loadPlayerList: function() {
			var $list = $('#divTransferTo #transferList');
			$list.empty();
			for(var i = 0; i < _mainPage.players.length; i++) {
				// Don't add the player selected as "from"
				if(i != _mainPage.fromIndex)
					$list.append(_mainPage.buildPlayerHtml(i, _mainPage.players[i]));
			}
			$('#divTransferTo #transferList a').click(_transferToPage.transferTo);
		},

		transferTo: function(e) {
			_mainPage.toIndex = $(this).attr('index');
			jqt.goTo('#divTransferAmount', 'slide');
		}
	};

	$('#divTransferTo').bind('pageAnimationStart', function(event, info) {
		if(info.direction == 'in')
			_transferToPage.load();
	});
	////////////////////////////////////////////////////////////////////////////////

	////////////////////////////////////////////////////////////////////////////////
	// Transfer Amount page
	var _transferAmountPage = {
		amount: 0,

		load: function() {
			_transferAmountPage.reset();
			$('#divTransferAmount #fromName').text(_mainPage.players[_mainPage.fromIndex].name);
			$('#divTransferAmount #toName').text(_mainPage.players[_mainPage.toIndex].name);
			// Handle "all in" button
			$('#divTransferAmount #btnAllIn').text('$' + _mainPage.players[_mainPage.fromIndex].cash)
				.parent().toggle(_mainPage.fromIndex != BANK
						&& _mainPage.fromIndex != ALL_PLAYERS
						&& _mainPage.toIndex != ALL_PLAYERS);
		},

		updateAmount: function() {
			var fromIndex = _mainPage.fromIndex,
				toIndex = _mainPage.toIndex,
				amount = _transferAmountPage.amount,
				total = '$' + amount,
				fromRemain = (fromIndex == FREE_PARKING || fromIndex >= FIRST_PLAYER ?
							'($' + (_mainPage.players[fromIndex].cash - amount * (toIndex == ALL_PLAYERS ? _mainPage.players.length - FIRST_PLAYER - 1 : 1) + ')') :
							''),
				toRemain = (toIndex == FREE_PARKING || toIndex >= FIRST_PLAYER ?
							'($' + (_mainPage.players[toIndex].cash + amount * (fromIndex == ALL_PLAYERS ? _mainPage.players.length - FIRST_PLAYER - 1 : 1) + ')') :
							'');
			$('#divTransferAmount #amount li').text(total);
			$('#divTransferAmount #fromRemain').text(fromRemain);
			$('#divTransferAmount #toRemain').text(toRemain);
		},

		reset: function() {
			_transferAmountPage.amount = 0;
			_transferAmountPage.updateAmount();
		},

		addMoney: function() {
			var add = parseInt($(this).text().replace(/[^0-9]/g, ''));
			_transferAmountPage.amount += add;
			_transferAmountPage.updateAmount();
		},

		doTransfer: function() {
			var fromIndex = _mainPage.fromIndex,
				toIndex = _mainPage.toIndex,
				amount = _transferAmountPage.amount;

			// Perform and log transaction
			_transferAmountPage.creditPlayerCash(fromIndex, toIndex, amount);
			_transferAmountPage.creditPlayerCash(toIndex, fromIndex, -amount);
			_mainPage.log.push([fromIndex, toIndex, amount]);

			_mainPage.savePlayers();
			_mainPage.saveLog();

			// Update player list and go home
			_mainPage.reloadPlayerList();
			jqt.goTo('#divMain', 'slide');
		},

		// Gives "amount" cash to toIndex player (fromIndex is unaffected--only specified to determine if it is all players)
		creditPlayerCash: function(fromIndex, toIndex, amount) {
			var cash = _mainPage.players[fromIndex].cash;

			// Credit "to" player
			// - Free Parking or regular player
			if(toIndex == FREE_PARKING || toIndex >= FIRST_PLAYER) {
				// If paying to all, add amount * (num players - 1)
				_mainPage.players[toIndex].cash += amount * (fromIndex == ALL_PLAYERS ? _mainPage.players.length - FIRST_PLAYER - 1 : 1);
			// - All Players
			} else if(toIndex == ALL_PLAYERS) {
				for(i = FIRST_PLAYER; i < _mainPage.players.length; i++) {
					// Don't credit "from" player
					if(i != fromIndex)
						_mainPage.players[i].cash += amount;
				}
			}
		}
	};

	$('#divTransferAmount').bind('pageAnimationStart', function(event, info) {
		if(info.direction == 'in')
			_transferAmountPage.load();
	});
	$('#divTransferAmount #btnTransfer').bind('click', _transferAmountPage.doTransfer);
	$('#divTransferAmount #btnReset').bind('click', _transferAmountPage.reset);
	$('#divTransferAmount ul.individual a').bind('click', _transferAmountPage.addMoney);
	////////////////////////////////////////////////////////////////////////////////

	////////////////////////////////////////////////////////////////////////////////
	// Log page
	var _logPage = {
		load: function() {
			_logPage.populateLog();
		},

		populateLog: function() {
			var i, $list = $('#divLog #logList');
			$list.empty();
			for(i = 0; i < _mainPage.log.length; i++)
				$list.prepend(_logPage.buildLogHtml(_mainPage.log[i]));
		},

		buildLogHtml: function(log) {
			return '<li>' + _mainPage.players[log[0]].name
				+ ' paid ' + _mainPage.players[log[1]].name
				+ ' $' + log[2] + '</li>';
		},

		doRollback: function() {
			var log = _mainPage.log.pop();

			if(!log) {
				alert('Nothing to rollback!');
			} else {
				// Reverse last action (note to/from are swapped)
				_transferAmountPage.creditPlayerCash(log[1], log[0], log[2]);
				_transferAmountPage.creditPlayerCash(log[0], log[1], -log[2]);

				_mainPage.savePlayers();
				_mainPage.saveLog();

				_mainPage.reloadPlayerList();
				jqt.goBack();
			}
		}
	};

	$('#divLog').bind('pageAnimationStart', function(event, info) {
		if(info.direction == 'in')
			_logPage.load();
	});
	$('#divLog #btnRollback').bind('click', _logPage.doRollback);
	////////////////////////////////////////////////////////////////////////////////

	// On all animation end, unselect items
	$('body > div').bind('pageAnimationEnd', function(event, info) {
		if(info.direction == 'out')
			$.fn.unselect();
	});

	function showDebug(html) {
		$('body > div.current').eq(0).append('<div><a href="#" class="closeme">[x]</a> query time: ' + new Date() + '<br>' + html + '</div>');
		$('a.closeme').click(function() {$(this).parent().remove(); return false;});
	}

});
