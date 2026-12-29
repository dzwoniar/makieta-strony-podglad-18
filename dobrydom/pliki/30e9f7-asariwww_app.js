//------------------------------------------------------------------------------
// sengine map js
//------------------------------------------------------------------------------

(function($) {

	'use strict';

    var $body, mapEngine, bootstrap, debug;

    $.ajaxSetup({
        cache: true
    });

	// =================================================================================================
	// DOCUMENT-READY
	// =================================================================================================

	$(document).ready(function() {

		bootstrap = window.bootstrap;

		$body = $('body:first');
		mapEngine = 0 | $body.hasClass('map-openstreet');
        debug = $body.hasClass('debug');

        // -------------------------------------------------
if (debug)
	console.log('mapEngine = ' + mapEngine + "\n");
        // -------------------------------------------------

		var gmaps_wait, gmaps_wait_count = 0;

		jQuery('.asariwww_wyszukiwarka_zaawansowana').fadeIn('slow');

		jQuery('.awww_locauto').searchAutocomp();

		jQuery('a.colorbox').colorbox({transition:'none',rel:'gal',photo:true});

		asariplug_validate_responsive();

		jQuery(window).resize(function() {
			asariplug_validate_responsive();
		});

		jQuery('.awww_check').awwwCheckAgr();

		jQuery('.asariplug_netgmx_checktree').netgmxCheckTree();


		// Popups check

		var $popups = $body.find('.popup-link,.popup-show');
		if (isThere($popups))
			popups_init();

		// ---------------------------------------------------

		//$(window).load(function() {
			gmaps_check_init();
		//});


		// =================================================================================================
		// Funkcje wewnątrz doc-ready


		// ------------------------------------------------------------------------------
		// Popups
		// ------------------------------------------------------------------------------

		function popups_init() {

			/*if (debug)
			    console.log("\n" + 'popups_init() called...' + "\n");*/

			var newBS = (typeof (bootstrap) == 'object');

if (debug)
	console.log("\n" + 'typeof "bootstrap" = ' + typeof(bootstrap) + "\n");

			if ( (typeof($(document).modal) != 'function') // Bootstrap <=4.x (missing)
				&& !newBS ) // Bootstrap 5.x
				return false;

if (debug)
	console.log('newBS = ' + newBS + "\n");

			var delayHide_default = 3; // seconds

			// internal initialization
			var index = 1;

			$popups.each(function() {
				var $popupTag = $(this),
						$popup,
						content = '',
						type = 0,
						delayHide = -1;

				if ($popupTag.hasClass('popup-link')) {
				    /*if (debug)
					    console.log("\n" + 'Linked popup found - index #' + index + "\n");*/

					var $content = $popupTag.next('.popup-content');
					if (!isThere($content))
						$content = $popupTag.closest('div').find('.popup-content:first');

					//content = $content.text();
					content = $content.html();
					content = _popup_content_format(content);

					$content.remove();

					$popup = $(_popup_html(content, index));

					if (newBS) { // for Bootstrap 5.x

						var popupBS = new bootstrap.Modal($popup);

						$popupTag.on('click', (evt) => {
							evt.preventDefault();

							popupBS.toggle();
						});

					} else { // old Bootstrap

						$popupTag.on('click', (evt) => {
							evt.preventDefault();

							if ($popup.is(':hidden'))
								$popup.modal('show');
							else
								$popup.modal('hide');
						});
					}

					index++;

				} else if ($popupTag.hasClass('popup-show')) {
					/*if (debug)
				        console.log("\n" + 'Immediate popup found - index #' + index + "\n");*/

					//content = ($popupTag.data('content') || $popupTag.text());
					content = ($popupTag.data('content') || $popupTag.html());
					content = _popup_content_format(content);

					type = ($popupTag.data('type') || type);

					$popup = $(_popup_html(content, index, type));
					$popup.modal('show');

					delayHide = ($popupTag.data('wait') || delayHide);
					/*if (debug)
					    console.log("\n" + 'WAIT = ' + wait + "\n");*/

					if (delayHide == -1)
						delayHide = delayHide_default;

					if (delayHide)
						window.setTimeout(function($popup) {
						    /*if (debug)
							    console.log("\n\n" + 'Closing the popup...' + "\n");*/

							$popup.modal('hide');

						}, delayHide * 1000);

					index++;
				}

			});

		}

		// ------------------------

		function _popup_content_format(content) {

			content = content.replace(/\[(\/)?b\]/g, '<$1strong>', content); // [b]...[/b] -> <strong>...</strong>
			content = content.replace(/\[[^\]]*\]/g, '', content); // usuwanie pozostałych [...], [/...]
			content = content.replace(/\||\\n/g, '<br>'); // separator: "|" lub "\n"

			return content;
		}

		// ------------------------

		function _popup_html(content, index, type) {

			if (typeof(index) == 'undefined')
				index = 1;
			if (typeof(type) == 'undefined')
				type = 0;
			else
				type = Number(type);

			var newEl = '<div class="popup';
			if (type)
				switch (type) {
					case 1:
						newEl += ' type-ok';
						break;
					case 2:
						newEl += ' type-error';
						break;
					default:
						break;
				}
			newEl += ' modal fade" id="popup-' + index + '">';
			newEl += '<div class="modal-dialog modal-dialog-centered modal-dialog-scrollable" role="document">';
			newEl += '<div class="modal-content">';
			newEl += '<div class="modal-header">';
			newEl += '<button type="button" class="close" data-dismiss="modal" data-bs-dismiss="modal" aria-label="Close"><span aria-hidden="true">&times;</span></button>';
			// newEl += '<h4 class="modal-title" id="popup-label">Test</h4>';
			newEl += '</div><!-- /.modal-header -->';
			newEl += '<div class="modal-body">';
			newEl += content;
			newEl += '</div><!-- /.modal-body -->';
			//if (type == 2) { // TODO: "setTimeout... $popup.modal('hide')"
			newEl += '<div class="modal-footer">';
			newEl += '<button type="button" class="button confirm" data-dismiss="modal" data-bs-dismiss="modal">OK</button>'; // "data-bs-..." -> Bootstrap 5.x
			newEl += '</div><!-- /.modal-footer -->';
			//}
			newEl += '</div><!-- /.modal-content -->';
			newEl += '</div><!-- /.modal-dialog -->';
			newEl += '</div>'; //<!-- /.popup.modal --> (comment excluded from HTML due to Bootstrap bug)

			return newEl;
		}



		// ----------------------------------------------------------------------------------
		// Mapy - sprawdzenie

		function gmaps_check_init() {

			//map engine check
			if (window.mapConfig && window.mapConfig.mapEngine > 0) {
				return false;
			}

			if (isGmapsLoaded()) {

				gmapsSubpages_init();
				gmaps_noFont();

			} else if (gmaps_wait_count < 10) { // failover retries
				gmaps_wait = setTimeout(function() { gmaps_check_init(); }, 250 + (gmaps_wait_count * 250));
				gmaps_wait_count++;

				if (debug)
                    console.log('[Plugin: Google Maps - Subpages/Addons] Google Maps API not loaded yet. Initialization retry #' + gmaps_wait_count + "\n");
			}
		}

		// -------------------------------------------
		// Mapy - start

		function gmapsSubpages_init() {

			// -------------------------------------------
			// Oferta

			if (debug)
				console.log('[Plugin: Google Maps - Subpages] Started...' + "\n");

			var $propertyMap = $('.property_map');
			if (isThere($propertyMap)) {

				$propertyMap.each(function() {
					let $this = $(this),
						$mapContainer = $this.closest('.property_map_container');
					if ($mapContainer.length == 0)
						$mapContainer = $this.parent();

					let propertyPos = $this.data('position'),
						propertyLat = null,
						propertyLng = null,
						propertyLat_default = 52,
						propertyLng_default = 21;

					if (!propertyPos) {
						propertyLat = $this.data('positionLat');
						if (!propertyLat) {
							$mapContainer.css('display', 'none');
							return false;
						}
						propertyLng = $this.data('positionLng');
					} else {
						var delim = '';
						if (propertyPos.indexOf(';') != -1)
							delim = ';';
						else if (propertyPos.indexOf(',') != -1)
							delim = ',';
						else {
							$mapContainer.css('display', 'none');
							return false;
						}

						let pos_tmp = propertyPos.split(delim);
						if (!pos_tmp[0] || !pos_tmp[1]) {
							$mapContainer.css('display', 'none');
							return false;
						}
						propertyLat = parseFloat(pos_tmp[0]);
						propertyLng = parseFloat(pos_tmp[1]);
					}

					var elementId = $this.attr('id');
					if (!elementId)
						return false;

					google.maps.event.addDomListener(window, 'load', asariwww_offer_map(elementId, propertyLat, propertyLng));
				});

			}

			// init map for offer details for shortcode lista-ofert
			$('.offer-map').each(function () {
				var $this = $(this),
					elId = $this.attr('id'),
					lng = $this.data('lng'),
					lat = $this.data('lat');
				if(elId && lng && lat) {
					google.maps.event.addDomListener(window, 'load', asariwww_offer_map(elId, lat, lng));
				} else {
					elId && $('#' + elId).remove();
				}
			});

			// -------------------------------------------
			// Kontakt

			var $contactRowMap = $('.contact_row_map');
			if (isThere($contactRowMap)) {

				$contactRowMap.each(function() {
					let $this = $(this),
						$mapContainer = $this.closest('.contact_row_map_container');
					if ($mapContainer.length == 0)
						$mapContainer = $this.parent();
					let officeAddress = $this.data('officeAddress');

					if (!officeAddress) {
						$mapContainer.css('display', 'none');
						return false;
					}
					var officeId = $this.data('officeId');

					//markerIcon = '/wp-content/themes/asaritemplate6/assets/img/marker.png';
					google.maps.event.addDomListener(window, 'load', asariwww_map_geo('contact_row_map_' + officeId, officeAddress));
				});

			}

			// init map for contacts for shortcode kontakty
			$('.contact-map').each(function () {
				let $this = $(this),
					elId = $this.attr('id'),
					address = $this.data('address');

				if (elId && address && google)
					google.maps.event.addDomListener(window, 'load', asariwww_map_geo(elId, address));
				else
					elId && $('#' + elId).remove();
			});

		}

		// ----------------------------------------------------------------------------------
		// Zopobiegamy dołączaniu czcionki Roboto przez GMaps do nagłówka strony

		function gmaps_noFont() {

			var head = jQuery('head')[0],
				insertBefore = head.insertBefore;
			head.insertBefore = function(newElement, referenceElement) {
				if (newElement.href && newElement.href.indexOf('https://fonts.googleapis.com/css?family=Roboto') === 0)
					return;
				insertBefore.call(head, newElement, referenceElement);
			};

		}

		// ----------------------------------------------------------------------------------

		function isGmapsLoaded() {
            /*if (debug) {
                console.log('typeof window.MarkerClusterer = ' + typeof window.MarkerClusterer + "\n");
                console.log('typeof window.MarkerWithLabel = ' + typeof window.MarkerWithLabel + "\n");
                console.log('typeof window.InfoBox = ' + typeof window.InfoBox + "\n");
            }*/

			return (
				(typeof window.google == 'object')
				&& (typeof window.google.maps == 'object')
				&& (typeof window.google.maps.LatLng == 'function')

				/*&& (typeof window.MarkerClusterer == 'function')
				&& (typeof window.MarkerWithLabel == 'function')
				&& (typeof window.InfoBox == 'function')*/
			)
		}

		// ----------------------------------------------------------------------------------

	}); // document.ready /

//})(jQuery);


// =================================================================================================

//------------------------------------------------------------------------------
// checkbox select
//------------------------------------------------------------------------------
//(function($) {

	$.fn.awwwCheckAgr = function(options) {

		var settings = $.extend({
			imgExt: ''
		}, options);

		return this.each(function() {

			var $html = $('html'),
				$this = $(this);

			$this.wrap('<div class="netgmx_checkselect" />');
			$this.before('<div class="netgmx_checkselect_label">' + $(this).attr('title') + '</div>');

			$this.addClass('netgmx_checkselect_boxes');

			// reakcja na kliknięcie i dotknięcie poza elementem

			$html.on('touchend', function(event) {

				$this.css('display', 'none');

			});

			$this.parents('.netgmx_checkselect').on('touchend', function(event) {

				event.stopPropagation();

			});

			// poprawka po najechaniu

			$this.prev('.netgmx_checkselect_label').on('mouseenter', function() {

				$this.width($this.prev().outerWidth());

			});

			// reakcja na dotknięcie

			$this.prev('.netgmx_checkselect_label').on('touchend', function() {

				if ($this.css('display') == 'block')
					$this.css('display', 'none');
				else
					$this.css('display', 'block').width($this.prev('.netgmx_checkselect_label').outerWidth() - 2);
			});

			// reakcja na dotknięcie windows phone

			if (window.navigator.msPointerEnabled) {

				$html.on('MSPointerUp', function(event) {

					$this.css('display', 'none');

				});

				$this.parents('.netgmx_checkselect').on('MSPointerUp', function(event) {

					event.stopPropagation();

				}).prev('.netgmx_checkselect_label').on('MSPointerUp', function() {

					if ($this.css('display') == 'block')
						$this.css('display', 'none');
					else {
						$this.css('display', 'block');
						$this.width($this.prev('.netgmx_checkselect_label').outerWidth() - 2);
					}

				});

			}


			var str = '';
			$this.find('input[type="checkbox"]:checked').each(function() {
				str += $(this).next('span').html() + ', ';
			});

			if (str == '')
				$this.prev('.netgmx_checkselect_label').html('<span>' + $(this).attr('title') + '</span>');
			else
				$this.prev('.netgmx_checkselect_label').html('<span>' + str + '</span>');

			if (settings.imgExt != '')
				$this.prev('.netgmx_checkselect_label').append('<img src="' + settings.imgExt + '" alt="" style="position:absolute;top:10px;right:5px;">');

			$this.change(function() {

				var st = '';
				$(this).find('input[type="checkbox"]:checked').each(function() {
					st += $(this).next('span').html() + ', ';
				});

				if (st == '')
					$this.prev('.netgmx_checkselect_label').html('<span>' + $this.attr('title') + '</span>');
				else
					$this.prev('.netgmx_checkselect_label').html('<span>' + st + '</span>');

				if (settings.imgExt != '')
					$this.prev().append('<img src="' + settings.imgExt + '" alt="" style="position:absolute;top:10px;right:5px;">');

			});

			jQuery(window).load(function() {
				$this.width($this.prev('.netgmx_checkselect_label').outerWidth() - 2);
			});

		});

	};

//}(jQuery));


// ------------------------------------------------------------------------------
// wyszukiwarka - autocompleter - lokalizacje
// ------------------------------------------------------------------------------

var oxhr;

//(function($) {

	$.fn.searchAutocomp = function() {

		return this.each(function() {

			var $this = $(this);

			// autocompleter

			$this.wrap('<div class="netgmx_autocompleter" />');
			/*$this.after('<div class="netgmx_autocompleter_selected"><div class="netgmx_autocompleter_selected_slider"> </div><img class="netgmx_autocompleter_selected_slider_down" src="/wp-content/themes/asaritemplate/gfx/ico-location-up2.jpg" onclick="searchAutocomp_down()"><img class="netgmx_autocompleter_selected_slider_up" src="/wp-content/themes/asaritemplate/gfx/ico-location-down2.jpg" onclick="searchAutocomp_up()"></div>');*/
			$this.after('<div class="netgmx_autocompleter_selected"><div class="netgmx_autocompleter_selected_slider"> </div></div>');
			$this.after('<div class="netgmx_autocompleter_proposed"></div>');

			// already selected

			var $loc_json = $('.f_location_locality_json');

			if ($loc_json.html() != '')
			{
				try
				{
					var dat = jQuery.parseJSON($loc_json.html());

					for (var i = 0; i < dat.length; i++)
						searchAutocomp_addSel(this, dat[i].normalizedName, dat[i].endName);
				}
				catch(err) {}
			}

			// ---
			var $html = $('html');

			// zniknięcie po kliknięciu / dotknięciu poza

	        $html.on('touchend', function(event) {

	         	$this.next('.netgmx_autocompleter_proposed').css('display', 'none');

	        });

	        $this.parents('.netgmx_autocompleter').on('touchend', function(event) {

	         	event.stopPropagation();

	        });

	        $html.on('mouseup', function(event) {

	         	$this.next('.netgmx_autocompleter_proposed').css('display', 'none');

	        });

	        $this.parents('.netgmx_autocompleter').on('mouseup', function(event) {

	         	event.stopPropagation();

	        });

			if (window.navigator.msPointerEnabled) {

	        	$html.on('MSPointerUp', function(event) {

		         	$this.next('.netgmx_autocompleter_proposed').css('display', 'none');

		        });

		        $this.parents('.netgmx_autocompleter').on('MSPointerUp', function(event) {

		         	event.stopPropagation();

		        });

			}


			// zniknięcie na focusout

			$this.focusout(function() {

				$this.next('.netgmx_autocompleter_proposed').fadeOut('fast');

			});


			// ustawienie kursora po dotknięciu gdziekolwiek

			$this.parents('.netgmx_autocompleter').on('touchend', function(event){

	         	$this.focus();

	        } );

	        $this.parents('.netgmx_autocompleter').on('MSPointerUp', function(event){

	         	$this.focus();

	        } );

	        $this.parents('.netgmx_autocompleter').on('mouseup', function(event){

	         	$this.focus();

	        } );


			// wyszukiwanie

			$this.keyup(function() {

				var $ac_proposed = $('.netgmx_autocompleter_proposed');
	        	$ac_proposed.html('<p style="text-align:center">wczytywanie...</p>');
	        	if (oxhr)
                      oxhr.abort();

	        	var xn = $(this).val();
	        	var pn = '';

	        	oxhr = $.ajax({
	        		url: '/?asariajax=autoloc',
                      dataType: 'json',
                      type:'post',
                      data: {q: xn, p: pn},
                      success: function(data) {

						    $ac_proposed.empty();
						    $.each(data, function (i, loc) {
						    	// shortName to HTML z autoloc (części nazwy escapowane po stronie serwera)
						    	$('<div>').html(loc.shortName).on('click', function () {
						    		jQuery(this).parent().prev('input').val('');
						    		jQuery(this).parent().fadeOut('fast');
						    		searchAutocomp_addSel(this, loc.normalizedName, loc.endName);
						    	}).appendTo($ac_proposed);
						    });

						    $ac_proposed.css('display', 'block');

				  }})

	        });

			jQuery(document).ready(function() {

				searchAutocomp_validbuttons();
			});

		});

	};

	$.fn.searchAutocomp.addSel = function(a) {
		var str = a;

		$('.netgmx_autocompleter_selected').append(a);
	};


	// ============================================================
	// Narzędzia

	function isThere(el) {
		return ((typeof el != 'undefined') && (el.length > 0));
	}

	// --------------------------------------------------------

	function isMobile() {
		return (Math.round($(window).width()) < 768); // - 17
	}

}(jQuery));


// =================================================================================================
// =================================================================================================

// ------------------------------------------------------------------------------
// Funkcje
// ------------------------------------------------------------------------------

function searchAutocomp_addSel(el, strpath, strname)
{
	var $div = jQuery('<div>').on('click', function () { jQuery(this).remove(); searchAutocomp_validbuttons(); })
		.append('<i class="fa fa-close" style="color:#ff0000"></i> ')
		.append(document.createTextNode(strname))
		.append(jQuery('<input type="hidden" name="f_location_locality[]">').val(strpath));

	jQuery('.netgmx_autocompleter_selected_slider').append($div);

	searchAutocomp_validbuttons();
}

function searchAutocomp_up()
{
	var $ac_ss = jQuery('.netgmx_autocompleter_selected_slider');
	var position = $ac_ss.position();
	var nw = position.top - 15;
	//p.css('top',nw+'px');

	$ac_ss.animate({
	    top: nw
	    }, 500, function() {
	    searchAutocomp_validbuttons();
	});

	//searchAutocomp_validbuttons();
}

function searchAutocomp_down()
{
	var $ac_ss = jQuery('.netgmx_autocompleter_selected_slider'),
		position = $ac_ss.position(),
		nw = position.top + 15;

	//$ac_ss.css('top', nw+'px');
	//searchAutocomp_validbuttons();

	$ac_ss.animate({
	    top: nw
	    }, 500, function() {
	    searchAutocomp_validbuttons();
	});

}

function searchAutocomp_validbuttons()
{
	var $ac_s = jQuery('.netgmx_autocompleter_selected'),
		$ac_ss = jQuery('.netgmx_autocompleter_selected_slider');

	var position = $ac_ss.position();
	if (position.top >= 0)
	{
		jQuery('.netgmx_autocompleter_selected_slider_down').css('display', 'none');
		$ac_ss.css('top', 0);
	}
	else
		jQuery('.netgmx_autocompleter_selected_slider_down').css('display', 'block');


	if (($ac_ss.height() + position.top) <= $ac_s.height() )
	{
		jQuery('.netgmx_autocompleter_selected_slider_up').css('display', 'none');
		//$ac_ss.css('top', 0);
	}
	else
		jQuery('.netgmx_autocompleter_selected_slider_up').css('display', 'block');

}

function cancelBubble(e) {
    var evt = e ? e : window.event;
    if (evt.stopPropagation) evt.stopPropagation();
    if (evt.cancelBubble != null) evt.cancelBubble = true;
}

// ------------------------------------------------------------------------------
// responsywność
// ------------------------------------------------------------------------------

function asariplug_validate_responsive()
{

	// kalkulator

	jQuery('.asariplug_kalkulator').each(function() {
		var $this = jQuery(this);

		if ($this.width() > 410)
			$this.find('td').css({'display': 'table-cell', 'width': 'auto'});

		else //if ($this.width() <= 410)
			$this.find('td').css({'display': 'block', 'width': '100%'});

		$this.find('td:nth-child(2) input[type="text"]').css('width', '100%');

	});

	// zespół

	/*jQuery('.asariplug_worker_row').each(function() {
		var $this = jQuery(this);

		if ($this.width() > 410)
		{
			$this.find('.span3').css({'clear': 'none', 'float': 'left', 'width': '36%'});

			$this.find('.span9').css({'float': 'right', 'width': '60%'});
		}

		else //if ($this.width() <= 410)
		{
			$this.find('.span3').css({'clear': 'both', 'float': 'none', 'width': '100%'});

			$this.find('.span9').css({'float': 'none', 'width': '100%'});
		}
	});*/

	// formularze zgłoszeniowe

	jQuery('.asariwww_zglosform_container').each(function() {
		var $this = jQuery(this);

		if ($this.width() > 800)
		{
			$this.children('.asariwww_zglosform_col_right').css({'float': 'right', 'width': '48%'});
			$this.children('.asariwww_zglosform_col_left').css({'float': 'left', 'width': '48%'});
		}

		else //if ($this.width() <= 800)
		{
			$this.children('.asariwww_zglosform_col_right').css({'float': 'none', 'width': '100%'});
			$this.children('.asariwww_zglosform_col_left').css({'float': 'none', 'width': '100%'});
		}

	});

	// szczegóły oferty

	jQuery('.asariwww_offer_details').each(function() {
		var $this = jQuery(this);

		if ($this.width() > 500)
		{
			$this.children('.asariwww_offer_right').css({'float': 'right', 'width': '48%'});
			$this.children('.asariwww_offer_left').css({'float': 'left', 'width': '48%'});
		}

		else //if ($this.width() <= 500)
		{
			$this.children('.asariwww_offer_right,.asariwww_offer_left').css({'float': 'none', 'width': '99%'});
		}

	});


	// lista ofert

	jQuery('.asariwww_offers_list').each(function() {
		var $this = jQuery(this);

		if ($this.width() >= 900)
			$this.children('.asariwww_offers_block').css('width', '30%');

		if (($this.width()) < 900 && (jQuery(this).width() > 500))
			$this.children('.asariwww_offers_block').css('width', '48%');

		if ($this.width() < 500)
			$this.children('.asariwww_offers_block').css('width', '98%');
	});


	jQuery('.asariwww_offers_row').each(function() {
		var $this = jQuery(this);

		if ($this.width() > 410)
		{
			$this.find('.span3').css({'clear': 'none', 'float': 'left', 'width': '36%'});

			$this.find('.span9').css({'float': 'right', 'width': '60%'});
		}

		else //if ($this.width() <= 410)
		{
			$this.find('.span3').css({'clear': 'both', 'float': 'none', 'width': '100%'});

			$this.find('.span9').css({'float': 'none', 'width': '100%'});
		}

	});

	// wyszukiwarka

	jQuery('.asariwww_wyszukiwarka_zaawansowana').each(function() {
		var $this = jQuery(this),
			prim;

		if ($this.width() >= 600)
		{
			$this.find('.asariwww_wyszukiwarka_col').css({'float': 'left', 'margin-left': '1%', 'width': '32%'})
				.filter(':first-child').css('margin-left', 0);
			//$this.find('.asariwww_wyszukiwarka_col:first-child').css('margin-left','0%');

			// rynek kolumny
			prim = $this.find('.asariwww_wyszukiwarka_secondary').detach();
			$this.find('.asariwww_wyszukiwarka_col_2').prepend(prim);

			// piwnica i taras
			prim = $this.find('.asariwww_wyszukiwarka_piwtar').detach();
			$this.find('.asariwww_wyszukiwarka_col_2').append(prim);

			$this.find('.asariwww_wyszukiwarka_col_3').css('float', 'right');
		}

		if ($this.width() < 600)
		{
			$this.find('.asariwww_wyszukiwarka_col').css({'float': 'none', 'margin-left': 0, 'width': 'auto'})
				.filter(':first-child').css('margin-left', 0);

			// rynek kolumny
			prim = $this.find('.asariwww_wyszukiwarka_secondary').detach();
			$this.find('.asariwww_wyszukiwarka_primary').after(prim);

			// piwnica i taras
			prim = $this.find('.asariwww_wyszukiwarka_piwtar').detach();
			$this.find('.asariwww_wyszukiwarka_col_1').append(prim);
		}

	});

	// wyszukiwarka prosta

	jQuery('.asariwww_wyszukiwarka_prosta').each(function() {

		$this = jQuery(this);

		if ($this.width() > 400)
		{
			$this.find('.asariwww_wyszukiwarka_col:nth-child(1)').css('width','22%');
			$this.find('.asariwww_wyszukiwarka_col:nth-child(2)').css('width','22%');
			$this.find('.asariwww_wyszukiwarka_col:nth-child(3)').css('width','52%');

			$this.find('.asariwww_wyszukiwarka_col').css({'float': 'left', 'margin-left': '1%'})
				.filter(':first-child').css('margin-left', 0);

			$this.find('.asariwww_wyszukiwarka_col_3').css({'clear': 'none', 'float': 'right', 'height': 'auto'});
		}

		else //if ($this.width() < 400)
		{
			$this.find('.asariwww_wyszukiwarka_col:last-child').css('height', '50px');

			$this.find('.asariwww_wyszukiwarka_col').css({'float': 'none', 'margin-left': 0, 'width': 'auto'})
				.filter(':first-child').css('margin-left', 0);

			$this.find('.asariwww_wyszukiwarka_col_3').css({'clear': 'both', 'height': '50px'});
		}

		$this.find('input[type="text"]').each(function() {

			var $this2 = jQuery(this),
				p = $this2.outerWidth(true) - $this.width();

			$this2.width($this2.parent().width() - p);

		});

	});

}

// ------------------------------------------------------------------------------
// Galeria
// ------------------------------------------------------------------------------

function ogleft(a)
{
	var p;
	p = jQuery('#'+a+' a:first-child').detach();
	p.appendTo('#'+a+'');
	p = null;
	jQuery('#'+a+' a').css('display', 'none').filter(':first-child').css('display', 'block');
}

function ogright(a)
{
	var p;
	p = jQuery('#'+a+' a:last-child').detach();
	p.prependTo('#'+a+'');
	p = null;
	jQuery('#'+a+' a').css('display', 'none').filter(':first-child').css('display', 'block');
}

function carl()
{
	var p;
	p = jQuery('#offer_fotos_car a:first-child').detach();
	p.appendTo('#offer_fotos_car');
	p = null;
}

function carr()
{
	var p;
	p = jQuery('#offer_fotos_car a:last-child').detach();
	p.prependTo('#offer_fotos_car');
	p = null;
}

function simg(a)
{
	jQuery('#offer_fotos_big a').css('display', 'none');
	jQuery('#'+a+'_b').css('display', 'block');
}


// ------------------------------------------------------------------------------
// Mapy
// ------------------------------------------------------------------------------

function asariplug_gmaps_callback() {

	if (jQuery('body:first').hasClass('debug')) {

		console.log('[Plugin: Google Maps Callback started...]' + "\n");
	}
}


// --------------------------------------
// Mapa z lokalizacją poprzez adres (Geocoder)

function asariwww_map_geo(elid, str)
{
	jQuery('#'+elid).removeClass('asariwww_offer_mapfix');
	jQuery('#'+elid).addClass('asariwww_offer_mapfix');

	var mapElement = document.getElementById(elid),
		mapCenter = new google.maps.LatLng(52, 52),

		mapOptions = {
			zoom: 13,
			center: mapCenter,
			mapTypeId: google.maps.MapTypeId.ROADMAP
			/*disableDefaultUI: false,
			scrollwheel: false*/
		};

/*if (debug) {
    console.log('typeof mapStyles = '+(typeof mapStyles)+"\n");
    console.log('typeof mapZoom = '+(typeof mapZoom)+"\n");
    console.log('typeof mapMarkerIcon = '+(typeof mapMarkerIcon)+"\n");
	console.log('typeof markerIcon = '+(typeof markerIcon)+"\n");
    console.log("\n");
}*/

	if (typeof mapStyles != 'undefined')
		mapOptions.styles = mapStyles;

	if (typeof mapZoom != 'undefined')
		mapOptions.zoom = mapZoom;

	var map = new google.maps.Map(mapElement, mapOptions),
		geocoder = new google.maps.Geocoder();

	geocoder.geocode({'address': str}, function(results, status) {
		if (status == google.maps.GeocoderStatus.OK) {

			map.setCenter(results[0].geometry.location);

			var markerOptions = {
				map: map,
				position: results[0].geometry.location
			};

			if (typeof mapMarkerIcon != 'undefined') // własny znacznik dla całej strony
				markerOptions.icon = mapMarkerIcon;
			else if (typeof markerIcon != 'undefined') // jw., zgodność wsteczna
				markerOptions.icon = markerIcon;

			var marker = new google.maps.Marker(markerOptions);

		} else
			alert('Nie można pokazać wybranej lokalizacji na mapie.');
	});
}

// --------------------------------------
// Mapa w szczegółach oferty

function asariwww_offer_map(elid, la, lo)
{
	var latlng = new google.maps.LatLng(la,lo),

		mapOptions = {
			zoom: 14,
			center: latlng,
			mapTypeId: google.maps.MapTypeId.ROADMAP
		};

	if (typeof mapStyles != 'undefined')
		mapOptions.styles = mapStyles;

	if (typeof mapZoom != 'undefined')
		mapOptions.zoom = mapZoom;

	var map = new google.maps.Map(document.getElementById(elid), mapOptions),

		markerOptions = {
			map: map,
			position: latlng/*,
			title: 'Lokalizacja'*/
		};

	if (typeof mapMarkerIcon != 'undefined') // własny znacznik dla całej strony
		markerOptions.icon = mapMarkerIcon;
	else if (typeof markerIcon != 'undefined') // jw., zgodność wsteczna
		markerOptions.icon = markerIcon;

	var marker = new google.maps.Marker(markerOptions);
}

// --------------------------------------
// Mapa v2 (temp) TODO: remove

function asariwww_offer_map2(elid, la, lo)
{
    /*jQuery('#'+elid).removeClass('asariwww_offer_mapfix');
    jQuery('#'+elid).addClass('asariwww_offer_mapfix');*/

    var latlng = new google.maps.LatLng(la, lo);

	//var infowindow = new google.maps.InfoWindow();

    var mapOptions = {
        zoom: 14,
        mapTypeId: google.maps.MapTypeId.ROADMAP
    };

	if (typeof mapStyles != 'undefined')
		mapOptions.styles = mapStyles;

	if (typeof mapZoom != 'undefined')
		mapOptions.zoom = mapZoom;

    var map = new google.maps.Map(document.getElementById(elid), mapOptions);

	var geocoder  = new google.maps.Geocoder();

    geocoder.geocode({'location': latlng},
        function (results, status)
        {
            if (status == google.maps.GeocoderStatus.OK)
            {
                map.setCenter(results[0].geometry.location);
                var marker = new google.maps.Marker({
                    map: map,
                    position: results[0].geometry.location
                });
            } else
                alert('Error: ' + status);
        });

	var markerOptions = {
		map: map,
		position: latlng/*,
		title: 'Lokalizacja'*/
	};

	if (typeof mapMarkerIcon != 'undefined')
		markerOptions.icon = mapMarkerIcon;
	else if (typeof markerIcon != 'undefined') // zgodność wsteczna
		markerOptions.icon = markerIcon;

	var marker = new google.maps.Marker(markerOptions);
}


// ------------------------------------------------------------------------------
// Koszyk (Ulubione)
// ------------------------------------------------------------------------------

function baskmod(element,ido) {

	jQuery.getJSON('/?asariajax=bask_sw&oid='+ido, {v: ido}, function (json) {

		if (json.inbasket == 1) {
		  jQuery(element).html('Usuń ze schowka');
		  jQuery('.offers_block_bask_'+ido).html('Usuń ze schowka');
		} else {
		  jQuery(element).html('Dodaj do schowka');
		  jQuery('.offers_block_bask_'+ido).html('Dodaj do schowka');
		}

		jQuery('.top_cart').html('Wybrane oferty ('+json.basknum+')');

		//$('.notatnik_widget_ajax').load('?asariajax=bask_side');
	});

	if (document.getElementById('asariwww_baskblock_' + ido) != null) {

		jQuery('#asariwww_baskblock_' + ido).slideUp('slow', function () {
			jQuery(this).remove();
		});
	}

}

function baskmod_offer(element,ido) {

  jQuery.getJSON('/?asariajax=bask_sw&oid='+ido, { v: ido }, function(json){

        if( json.inbasket==1 )
        {
          jQuery(element).html('USUŃ z wybranych');
          jQuery('.offers_block_bask_'+ido).html('USUŃ z wybranych');
        }
        else
        {
          jQuery(element).html('DODAJ do wybranych');
          jQuery('.offers_block_bask_'+ido).html('DODAJ do wybranych');
        }

     	jQuery('.top_cart').html('Wybrane oferty ('+json.basknum+')');

    });

}

function baskmod_offer_htmlo(element,ido,html_add,html_rem) {

  jQuery.getJSON('/?asariajax=bask_sw&oid='+ido, { v: ido }, function(json){

        if (json.inbasket == 1) {
			jQuery(element).html(html_rem);
			jQuery('.offers_block_bask_'+ido).html(html_rem);
        } else {
          jQuery(element).html(html_add);
          jQuery('.offers_block_bask_'+ido).html(html_add);
        }

    });

}
