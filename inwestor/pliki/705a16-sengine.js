//------------------------------------------------------------------------------
// checkbox select
//------------------------------------------------------------------------------
(function ($) {

    $.fn.asariplug_sengine_checkselect = function(options) {

        var settings = $.extend({
            imgExt: ''
        }, options);

        return this.each(function() {

            var $this = $(this);

            $(this).wrap('<div class="asariplug_sengine_checkselect" />');
            $(this).before('<div class="asariplug_sengine_checkselect_label">' + $(this).attr('title') + '</div>');

            $(this).addClass('asariplug_sengine_checkselect_boxes');

            // reakcja na kliknięcie i dotknięcie poza elementem

            $('html').on('touchend', function(event) {

                $this.css('display', 'none');

            });

            $(this).parents('.asariplug_sengine_checkselect').on('touchend', function(event) {

                event.stopPropagation();

            });

            // poprawka po najechaniu

            $(this).prev('.asariplug_sengine_checkselect_label').on('mouseenter', function() {


                //$this.width( $this.prev().outerWidth()  );
                var tw = $this.prev('.asariplug_sengine_checkselect_label').outerWidth();
                $this.css('min-width', tw + 'px');
                $this.css('width', 'auto');


            });

            // reakcja na dotknięcie

            $(this).prev('.asariplug_sengine_checkselect_label').on('touchend', function() {

                if ($this.css('display') == 'block')
                    $this.css('display', 'none');
                else {
                    $this.css('display', 'block');
                    $this.width($this.prev('.asariplug_sengine_checkselect_label').outerWidth() - 2);
                }
            });

            // reakcja na dotknięcie windows phone

            if (window.navigator.msPointerEnabled) {

                $('html').on('MSPointerUp', function(event) {

                    $this.css('display', 'none');

                });

                $(this).parents('.asariplug_sengine_checkselect').on('MSPointerUp', function(event) {

                    event.stopPropagation();

                });

                $(this).prev('.asariplug_sengine_checkselect_label').on('MSPointerUp', function() {

                    if ($this.css('display') == 'block')
                        $this.css('display', 'none');
                    else {
                        $this.css('display', 'block');
                        //$this.width( $this.prev('.asariplug_sengine_checkselect_label').outerWidth()-2  );
                        var tw = $this.prev('.asariplug_sengine_checkselect_label').outerWidth() - 2;
                        $this.css('min-width', tw + 'px');
                    }

                });

            }

            //

            var str = '';
            $(this).find('input[type="checkbox"]:checked, input[type="radio"]:checked').each(function() {
                str += $(this).next('span').html().trim() + ', ';
            });

            if (str == '') {
                $(this).prev('.asariplug_sengine_checkselect_label').html('<span>' + $(this).attr('title') + '</span>');
            }
            else {
                str = str.substring(0, str.length - 2);
                $(this).prev('.asariplug_sengine_checkselect_label').html('<span>' + str + '</span>');
            }

            if (settings.imgExt != '')
                $(this).prev('.asariplug_sengine_checkselect_label').append('<img src="' + settings.imgExt + '" alt="" style="position:absolute;top:10px;right:5px;">');

            $(this).change(function() {

                var st = '';
                $(this).find('input[type="checkbox"]:checked, input[type="radio"]:checked').each(function() {
                    st += $(this).next('span').html().trim() + ', ';
                });

                if (st == '') {
                    $(this).prev('.asariplug_sengine_checkselect_label').html('<span>' + $(this).attr('title') + '</span>');
                }
                else {
                    st = st.substring(0, st.length - 2);
                    $(this).prev('.asariplug_sengine_checkselect_label').html('<span>' + st + '</span>');
                }

                if (settings.imgExt != '')
                    $(this).prev().append('<img src="' + settings.imgExt + '" alt="" style="position:absolute;top:10px;right:5px;">');

            });


            jQuery(window).load(function() {
                var this_width = $this.prev('.asariplug_sengine_checkselect_label').outerWidth() - 2;
                $this.css('width', 'this_width');
            });

        });

    };

}(jQuery));


//------------------------------------------------------------------------------
// wyszukiwarka - autocompleter - lokalizacje
//------------------------------------------------------------------------------

var sengineAutocompOxhr;

(function($) {


    $.fn.asariplug_sengine_locAuto = function() {


        return this.each(function() {

            // autocompleter

            $(this).wrap('<div class="asariplug_sengine_locaAuto" />');
            $(this).parents('form').prepend('<div class="asariplug_sengine_locaAuto_selected"></div>');
            $(this).after('<div class="asariplug_sengine_locaAuto_proposed"></div>');

            // already selected

            var asel = $('.f_location_locality_json').html();
            if ((asel != '') && (asel != '[]')) {
                try {
                    var dat = jQuery.parseJSON(asel);
                    //console.log(dat);
                    for (var i = 0; i < dat.length; i++)
                        asariplug_sengine_locAuto_addSel(this, dat[i].normalizedName, dat[i].endName);
                }
                catch (err) {
                    //console.log('json error '+asel);
                }
            }

            // ---

            var $this = $(this);

            // zniknięcie po kliknięciu / dotknięciu poza


            $('html').on('touchend', function(event) {

                $this.next('.asariplug_sengine_locaAuto_proposed').css('display', 'none');

            });

            $this.parents('.asariplug_sengine_locaAuto').on('touchend', function (event) {

                event.stopPropagation();

            });

            $('html').on('mouseup', function(event) {

                $this.next('.asariplug_sengine_locaAuto_proposed').css('display', 'none');

            });

            $this.parents('.asariplug_sengine_locaAuto').on('mouseup', function (event) {

                event.stopPropagation();

            });

            if (window.navigator.msPointerEnabled) {

                $('html').on('MSPointerUp', function(event) {

                    $this.next('.asariplug_sengine_locaAuto_proposed').css('display', 'none');

                });

                $this.parents('.asariplug_sengine_locaAuto').on('MSPointerUp', function(event) {

                    event.stopPropagation();

                });

            }


            // zniknięcie na focusout

            $(this).focusout(function() {

                $(this).next('.asariplug_sengine_locaAuto_proposed').fadeOut('fast');

            });


            // ustawienie kursora po dotknięciu gdziekolwiek

            $this.parents('.asariplug_sengine_locaAuto').on('touchend', function(event) {

                $this.focus();

            });

            $this.parents('.asariplug_sengine_locaAuto').on('MSPointerUp', function(event) {

                $this.focus();

            });

            $this.parents('.asariplug_sengine_locaAuto').on('mouseup', function(event) {

                $this.focus();

            });


            // wyszukiwanie
            let debounceTimer;

            $(this).keyup(function() {

                var xn = $(this).val();
                var pn = '';

                var postData = {q: xn, p: pn};

                if ($this.parents('form').data('type')) {
                    postData.type = $this.parents('form').data('type');
                }

                $('.asariplug_sengine_locaAuto_proposed').html('<p style="text-align:center">wczytywanie...</p>');

                clearTimeout(debounceTimer); // Clear the previous timer

                debounceTimer = setTimeout(() => {
                    if (sengineAutocompOxhr)
                        sengineAutocompOxhr.abort();

                    sengineAutocompOxhr = $.ajax({
                        url: '/?asariajax=autoloc',
                        dataType: 'json',
                        type: 'post',
                        data: postData,
                        success: function(data) {

                            var $proposed = $('.asariplug_sengine_locaAuto_proposed').empty();
                            if (data.length == 0)
                                $proposed.append($('<div>').text('Brak wyników'));
                            $.each(data, function (i, loc) {
                                // shortName to HTML z autoloc (części nazwy escapowane po stronie serwera)
                                $('<div>').html(loc.shortName).on('click', function () {
                                    jQuery(this).parent().prev('input').val('');
                                    jQuery(this).parent().fadeOut('fast');
                                    asariplug_sengine_locAuto_addSel(this, loc.normalizedName, loc.endName);
                                }).appendTo($proposed);
                            });

                            $proposed.css('display', 'block');

                        }
                    })
                }, 500); // 500ms debounce

            });

        });

    };
    /*
     $.fn.searchAutocomp.addSel= function(a){
     var str=a;


     $('.asariplug_sengine_autocompleter_selected').append(a);
     };
     */
}(jQuery));

function asariplug_sengine_locAuto_addSel(el, strpath, strname) {
    var $a = jQuery('<a>').on('click', function () { jQuery(this).remove(); })
        .append('<i class="fa fa-close" style="color:#ff0000"></i> ')
        .append(document.createTextNode(strname))
        .append(jQuery('<input type="hidden" name="f_location_locality[]">').val(strpath));

    jQuery('.asariplug_sengine_locaAuto_selected').append($a);
}


//------------------------------------------------------------------------------
// responsive
//------------------------------------------------------------------------------

function asariplug_sengine_responsive() {

    jQuery('.asariplug_sengine_rowConf').each(function() {

        $this = jQuery(this);

        var colnum = 2;
        var notResponsive = 0;

        var classList = $this.attr('class').split(/\s+/);

        jQuery.each(classList, function(key, val) {
            //console.log(val);
            var els = val.split('_');
            if (els[3] == 'colNum' && parseInt(els[4]) > 0)
                colnum = parseInt(els[4]);

            if (els[3] == 'notResponsive')
                notResponsive = parseInt(els[4]);
            //console.log(els);
        });


        if (($this.width() > 600) || (notResponsive == 1)) {
            var pc = parseInt(100 / colnum);
            //$this.children('div').css('width', pc + '%');

            $this.children('div').each(function () {

                var colSpan = 1,
                    subClassStr = jQuery(this).attr('class');

                if (subClassStr) {
                    var subClassList = subClassStr.split(/\s+/);

                    jQuery.each(subClassList, function(key, val) {

                        //console.log(val);
                        var els = val.split('_');
                        if (els[2] == 'colSpan' && parseInt(els[3]) > 0) {
                            colSpan = parseInt(els[3]);
                            if (colSpan > colnum)
                                colSpan = colnum;
                        }
                    });
                }

                if (jQuery(this).is(':visible'))
                    jQuery(this).css('width', (pc * colSpan ) + '%');
            });

            $this.children('div').css('float', 'left');
        }
        else {
            $this.children('div').css({'float': 'none', 'width': '100%'});
        }

    });


    jQuery('.asariplug_sengine_rowElast').each(function() {

        $this = jQuery(this);
        var sw = $this.width();
        var cw = 250;

        var classList = $this.attr('class').split(/\s+/);
        jQuery.each(classList, function(key, val) {
            var els = val.split('_');
            if (els[3] == 'colWidth' && parseInt(els[4]) != 0)
            {
                cw = parseInt(els[4]);
            }
        });

        var rest = sw % cw;
        var num = parseInt(sw / cw);

        var partRest = parseInt(rest / num);

        var finalW = cw + partRest;

        if (num > 1) {
            //$this.children('div').css('width',(finalW*colSpan )+'px');

            $this.children('div').each(function() {

                var colSpan = 1,
                    subClassList = jQuery(this).attr('class').split(/\s+/);

                jQuery.each(subClassList, function (key, val) {

                    var els = val.split('_');
                    if (els[2] == 'colSpan' && parseInt(els[3]) > 0) {
                        colSpan = parseInt(els[3]);
                        if (colSpan > num)
                            colSpan = num;
                    }
                });

                if (jQuery(this).is(':visible'))
                    jQuery(this).css('width', (finalW * colSpan ) + 'px');
            });

            //$this.children('div').css('float','left');

            $this.children('div').addClass('asariplug_sengine_rowElast_colToLeft');


        }
        else {
            $this.children('div').css('width', '100%').removeClass('asariplug_sengine_rowElast_colToLeft');
        }

    });

}

//------------------------------------------------------------------------------
// section visibility
//------------------------------------------------------------------------------

function asariplug_sengine_hideSectionRefresh(it) {

    jQuery(it).parents('.asariplug_sengine').find('.asariplug_sengine_hideSection input').prop('disabled', false);

    jQuery(it).parents('.asariplug_sengine').find('.asariplug_sengine_hideSection').removeClass('asariplug_sengine_hideSection_hide');

    var sn = jQuery(it).parents('.asariplug_sengine').find('select[name="f_sectionName1"]').val();
    if (sn != 'Investment')
        sn += jQuery(it).parents('.asariplug_sengine').find('select[name="f_sectionName2"]').val();

    jQuery(it).parents('.asariplug_sengine').find('div[class*="asariplug_sengine_colSpan"] .asariplug_sengine_hideSection_' + sn).addClass('asariplug_sengine_hideSection_hide');

    jQuery(it).parents('.asariplug_sengine').find('.asariplug_sengine_hideSection_hide input[type="text"]').val('');

    jQuery(it).parents('.asariplug_sengine').find('.asariplug_sengine_hideSection_hide input[type="hidden"]').val('');

    jQuery(it).parents('.asariplug_sengine').find('.asariplug_sengine_hideSection_hide select').prop('selectedIndex', 0);

    jQuery(it).parents('.asariplug_sengine').find('.asariplug_sengine_hideSection_hide input[type="checkbox"]').each(function() {

        if (jQuery(this).is(':checked'))
            jQuery(this).trigger('click');

    });

    jQuery(it).parents('.asariplug_sengine').find('.asariplug_sengine_hideSection_hide input').prop('disabled', true);

    // advanced
    var t = jQuery(it).parents('form');

    if (jQuery(t[0]).hasClass('asariplug_sengine_hideAdvanced')) {
        //jQuery(t[0]).find('.asariplug_sengine_advancedblock').removeClass('asariplug_sengine_hideSectionAdvanced_sc3');

        jQuery(t[0]).find('.asariplug_sengine_advancedblock').removeClass('asariplug_sengine_hideSectionAdvanced_hide');
        jQuery(t[0]).find('.asariplug_sengine_hideSection_' + sn + '_advanced').addClass('asariplug_sengine_hideSectionAdvanced_hide');

        if(sn.indexOf('undefined') != -1){
            jQuery(t[0]).find('.asariplug_sengine_advancedblock').addClass('asariplug_sengine_hideSectionAdvanced_hide');
        }

        //jQuery(t[0]).find('.asariplug_sengine_hideSection_' + sn + '_advanced').addClass('asariplug_sengine_hideSectionAdvanced_hc3');
    }
    else {
        //jQuery(t[0]).find('.asariplug_sengine_advancedblock').removeClass('asariplug_sengine_hideSectionAdvanced_hc3');
        jQuery(t[0]).find('.asariplug_sengine_advancedblock.asariplug_sengine_hideSectionAdvanced_hide').each(function(ind, itm) {

            jQuery(itm).removeClass('asariplug_sengine_hideSectionAdvanced_hide');
            //jQuery(itm).addClass('asariplug_sengine_hideSectionAdvanced_sc3');

        });//removeClass('asariplug_sengine_hideSectionAdvanced_hide');
    }

    // ---------------------------------------------

    var $fields_hideCheck = jQuery(it).closest('.asariplug_sengine').find('div[class*="asariplug_sengine_colSpan"]');

    $fields_hideCheck.each(function() {
        var $this = jQuery(this);
        var $boxes = $this.find('.asariplug_common_box'),
            $hidden = $this.find('.asariplug_sengine_hideSection_hide');

        if ($hidden && ($boxes.length == $hidden.length)) {
            $this.css({'width': 0, 'display': 'none'});
        } else {
            if ($this.is(':hidden'))
                $this.css('display', 'block');
        }
    });

    asariplug_sengine_responsive();
}

//------------------------------------------------------------------------------
// advanced visibility
//------------------------------------------------------------------------------
function asariplug_sengine_showAdvanced(a) {
    var t = jQuery(a).parents('form');

    if (jQuery(t[0]).hasClass('asariplug_sengine_hideAdvanced')) {
        jQuery(a).parents('form').removeClass('asariplug_sengine_hideAdvanced');
    }
    else {
        jQuery(a).parents('form').addClass('asariplug_sengine_hideAdvanced');
    }

    asariplug_sengine_hideSectionRefresh(a);
}

//------------------------------------------------------------------------------
// doc ready functions
//------------------------------------------------------------------------------

// empty values in hidden sections

function asariplug_sengine_hiddenSectionValues() {
    var sengines = jQuery('.asariplug_sengine');

    sengines.each(function() {
        //jQuery(this).find('.asariplug_sengine_hideSection_hide input[type="text"]').val('');
        jQuery(this).find('.asariplug_sengine_hideSectionAdvanced_hide input[type="text"]').val('');

        //jQuery(this).find('.asariplug_sengine_hideSection_hide input[type="hidden"]').val('');
        jQuery(this).find('.asariplug_sengine_hideSectionAdvanced_hide input[type="hidden"]').val('');

        //jQuery(this).find('.asariplug_sengine_hideSection_hide select').prop('selectedIndex', 0);
        // 2018.01.30 - AWWW-5381:
        // jQuery(this).find('.asariplug_sengine_hideSectionAdvanced_hide select').prop('selectedIndex', 0);
    });
}

function asariplug_sengine_add_delete_btn_to_selects() {
    var $selects = jQuery('.asariplug_sengine select');

    var update_select = function ($select) {
        var $options = $select.find('option');
        var hasEmptyOption = false;
        var hasSelected = false;
        var $bSelect = $select.parent().find('.bootstrap-select');

        if (!$bSelect.length) {
            return;
        }
        var $bDropdown = $bSelect.children('.dropdown-toggle.selectpicker');

        $options.each(function (i) {
            if (jQuery(this).is(':selected')) {
                hasSelected = true;
            }
            if (jQuery(this).val() === '') {
                hasEmptyOption = true;
                $bSelect.find('li[rel="'+i+'"]').addClass('js-hidden');
            }
        });

        var $btnDelete = $bDropdown.find('.asariplugin_sengine_delete_btn');

        if (hasSelected && hasEmptyOption && $select.val() !== '') {
            if (!$btnDelete.length) {
                var $carete = $bDropdown.find('.caret');

                $btnDelete = jQuery("<span class='asariplugin_sengine_delete_btn'></span>");
                $bDropdown.append($btnDelete);

                if ($carete.length) {
                    var color = window.getComputedStyle($carete[0], '::after').getPropertyValue('color');
                    $btnDelete.css('color', color);
                }

                $btnDelete.on('click',  function (e) {
                    e.stopPropagation();

                    var $btn = jQuery(e.target);
                    var $bSelect = $btn.parents('.bootstrap-select');
                    var $selectPicker = $btn.parents('.asariplug_common_box').find('select');

                    $btn.remove();
                    $selectPicker.val('');
                    $selectPicker.selectpicker('render');
                    $bSelect.removeClass('selected-option-check');
                });
            }
        } else {
            if ($btnDelete.length) {
                $btnDelete.remove();
            }
        }
    };

    $selects.each(function() {
        var $select = jQuery(this);
        update_select($select);
        $select.on('change', function () {
            update_select(jQuery(this));
        });
    });
}

// format
Number.prototype.sengineFormat = function(n, x) {
    var re = '\\d(?=(\\d{' + (x || 3) + '})+' + (n > 0 ? '\\,' : '$') + ')';
    return this.toFixed(Math.max(0, ~~n)).replace(new RegExp(re, 'g'), '$& ');
};

//------------------------------------------------------------------------------
// DOCUMENT-READY
//------------------------------------------------------------------------------


jQuery(document).ready(function() {

    $sengineEl = jQuery('.asariplug_sengine');
    if (!$sengineEl.length)
        return;

    asariplug_sengine_responsive();

    jQuery(window).resize(function() {
        asariplug_sengine_responsive();
    });

    $sengineEl.find('select[name^="f_sectionName"],select[name="f_mortgageMarket"]').change(function() {
        asariplug_sengine_hideSectionRefresh(this);
    }).trigger('change');

    jQuery('.asariplug_sengine_locAuto_input').asariplug_sengine_locAuto();

    jQuery('.asariplug_sengine_checkselect_input').asariplug_sengine_checkselect();


    jQuery('.asariplug_sengine_dictionarySliderRange').each(function(ind, item) {

        jQuery(item).slider({
            range: true,
            min: jQuery(item).data('min'),
            max: jQuery(item).data('max'),
            step: jQuery(item).data('step'),
            values: [jQuery(item).data('start'), jQuery(item).data('stop')],


            slide: function(event, ui) {

                jQuery(item).prevAll('.juisliderStartValue').val(ui.values[0]);
                jQuery(item).prevAll('.juisliderStopValue').val(ui.values[1]);

                var moreChr = (ui.values[1] == jQuery(item).data('max')) ? '+' : '';

                jQuery(item).prevAll('.juisliderStart').html(ui.values[0].sengineFormat(0, 3));

                if (jQuery(item).data('unit') == '')
                    jQuery(item).prevAll('.juisliderStop').html(ui.values[1].sengineFormat(0, 3)+moreChr);
                else
                    jQuery(item).prevAll('.juisliderStop').html(ui.values[1].sengineFormat(0, 3)+moreChr+' '+jQuery(item).data('unit'));
            },

            stop: function(event, ui) {

                jQuery(item).prevAll('.juisliderStartValue').val(jQuery(item).slider('values', 0));
                jQuery(item).prevAll('.juisliderStopValue').val(jQuery(item).slider('values', 1));

                if (jQuery(item).slider('values', 1) == jQuery(item).data('max')) {
                    jQuery(item).prevAll('.juisliderStopValue').val('');

                    moreChr = '+';
                } else
                    moreChr = '';

                jQuery(item).prevAll('.juisliderStart').html(jQuery(item).slider('values', 0).sengineFormat(0, 3));

                if (jQuery(item).data('unit') == '')
                    jQuery(item).prevAll('.juisliderStop').html(jQuery(item).slider('values', 1).sengineFormat(0, 3)+moreChr);
                else
                    jQuery(item).prevAll('.juisliderStop').html(jQuery(item).slider('values', 1).sengineFormat(0, 3)+moreChr+' '+jQuery(item).data('unit'));
            }

        });

        var moreChr = (jQuery(item).slider('values', 1) == jQuery(item).data('max')) ? '+' : '';

        jQuery(item).prevAll('.juisliderStart').html(jQuery(item).slider('values', 0).sengineFormat(0, 3));

        if (jQuery(item).data('unit') == '')
            jQuery(item).prevAll('.juisliderStop').html(jQuery(item).slider('values', 1).sengineFormat(0, 3)+moreChr);
        else
            jQuery(item).prevAll('.juisliderStop').html(jQuery(item).slider('values', 1).sengineFormat(0, 3)+moreChr+' '+jQuery(item).data('unit'));

        jQuery(item).prevAll('.juisliderStartValue').val(jQuery(item).slider('values', 0));
        jQuery(item).prevAll('.juisliderStopValue').val(jQuery(item).slider('values', 1));

        if (jQuery(item).slider('values', 1) == jQuery(item).data('max'))
            jQuery(item).prevAll('.juisliderStopValue').val('');

    });

    //jQuery('.asariplug_sengine_mapsearch').mapsearch({});

    asariplug_sengine_hiddenSectionValues();

    asariplug_sengine_responsive();
    setTimeout(asariplug_sengine_add_delete_btn_to_selects, 500);
    $sengineEl.addClass('visible');
});

jQuery(window).load(function() {
    asariplug_sengine_responsive();
});